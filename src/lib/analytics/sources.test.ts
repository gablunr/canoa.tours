import { describe, expect, it } from 'vitest';
import { acquisitionChannel } from './sources';

describe('canal de entrada', () => {
	it.each([
		[{ referrer: 'google.es' }, 'search'],
		[{ referrer: 'www.google.com.do' }, 'search'],
		[{ referrer: 'br.search.yahoo.com' }, 'search'],
		[{ referrer: 'l.instagram.com' }, 'social'],
		[{ referrer: 't.co' }, 'social'],
		[{ referrer: 'www.youtube.com' }, 'social'],
		[{ referrer: 'chatgpt.com' }, 'ai'],
		[{ referrer: 'chat.openai.com' }, 'ai'],
		[{ referrer: 'perplexity.ai' }, 'ai'],
		[{ referrer: 'gemini.google.com' }, 'ai'],
		[{ referrer: 'google.com', medium: 'CPC' }, 'paid'],
		[{ source: 'instagram', medium: 'paid_social' }, 'paid'],
		[{ referrer: 'google.com', source: 'tiktok' }, 'social'],
		[{ medium: 'Newsletter' }, 'email'],
		[{ medium: 'organic' }, 'search'],
		[{ campaign: 'invierno' }, 'campaign'],
		[{ source: 'cartel' }, 'campaign'],
		[{ referrer: 'notgoogle.com' }, 'referral'],
		[{ referrer: 'google.com.example.org' }, 'referral'],
		[{ referrer: 'facebook.com.example.org' }, 'referral'],
		[{}, 'direct'],
	] as const)('atribuye %j al canal %s', (input, channel) => {
		expect(acquisitionChannel(input)).toBe(channel);
	});
});
