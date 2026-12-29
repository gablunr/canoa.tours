import asyncio
import argparse
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

site = 'sc-domain:canoa.tours'
today = datetime.now(ZoneInfo('America/Los_Angeles')).date()
executable = Path(sys.executable).parent / 'mcp-google-search-console'

async def query(client, dimensions, start, end, limit):
    result = await client.call_tool('gsc_query', {
        'site_url': site, 'date_from': str(start), 'date_to': str(end),
        'dimensions': dimensions, 'data_state': 'final', 'response_format': 'json',
        'row_limit': limit, 'type': 'web'
    })
    if result.is_error:
        raise RuntimeError('No se pudo consultar Search Console')
    data = json.loads(result.content[0].text)
    if data['meta']['site'] != site:
        raise ValueError('Propiedad incorrecta')
    return data['rows']

def metrics(row):
    return {k: row[k] for k in ('clicks', 'impressions', 'position')}

async def collect():
    server = StdioServerParameters(command=str(executable), args=['serve'])
    async with stdio_client(server) as (read, write), ClientSession(read, write) as client:
        await client.initialize()
        dates = await query(client, 'date', today-timedelta(days=370), today, 400)
        end = min(today-timedelta(days=1), max(datetime.fromisoformat(r['date']).date() for r in dates))
        reports = {}
        for days in (7, 30, 90, 365):
            start = end-timedelta(days=days-1)
            pages = await query(client, 'page', start, end, 100)
            queries = await query(client, 'query', start, end, 100)
            rows = []
            for p in pages:
                url = urlsplit(p['page'])
                if url.hostname == 'canoa.tours' and not url.query and re.fullmatch(r'/(?:[a-z0-9-]+(?:/[a-z0-9-]+)?)?',url.path) and not re.match(r'^/(account|manage|api|booking)(/|$)', url.path):
                    rows.append(dict(path=url.path, **metrics(p)))
            reports[str(days)] = {
                'from': str(start), 'to': str(end),
                'dates': [dict(date=r['date'], **metrics(r)) for r in dates if str(start)<=r['date']<=str(end)],
                'pages': rows,
                'queries': [dict(term=r['query'][:100], **metrics(r)) for r in queries if not re.search(r'@|[0-9]{6}',r['query'])]
            }
        return reports

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

def publish(reports):
    base = os.environ['SUPABASE_URL'].rstrip('/')
    if base != 'https://hmmdtiklajyahagjsdcw.supabase.co':
        raise ValueError('Proyecto distinto de Canoa')
    req = urllib.request.Request(base + '/rest/v1/rpc/analytics_save_search', data=json.dumps({'p_reports':reports}).encode(), headers={'apikey': os.environ['SUPABASE_SECRET_KEY'], 'Content-Type':'application/json'})
    with urllib.request.build_opener(NoRedirect).open(req, timeout=15) as result:
        print('Search Console', result.status, reports['30']['to'])

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--env-file', type=Path)
    parser.add_argument('--stdout', action='store_true')
    args = parser.parse_args()
    if args.env_file:
        for line in args.env_file.read_text().splitlines():
            name, _, value = line.partition('=')
            if name in ('SUPABASE_URL', 'SUPABASE_SECRET_KEY'):
                os.environ[name] = value.strip().strip(chr(34) + chr(39))
    data = asyncio.run(asyncio.wait_for(collect(), timeout=180))
    if args.stdout:
        print(json.dumps(data))
    else:
        publish(data)
