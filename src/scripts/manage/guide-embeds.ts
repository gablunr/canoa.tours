import { canInsertEmbed } from '../../lib/guides/guide-markdown';
import { actions } from 'astro:actions';
import { embedMarkdown, media, parseEmbed } from '../../lib/guides/guide-embeds';
import { actionErrorMessage, showMessage } from './form-helpers';
import { embedFields, readEmbedFields } from './guide-embed-fields';

export function initGuideEmbeds(root: HTMLElement, body: HTMLTextAreaElement, id: string, insert: (input: HTMLTextAreaElement, text: string) => void) {
	const dialog = root.querySelector<HTMLDialogElement>('[data-embed-dialog]');
	if (!dialog) return;
	const form = dialog.querySelector('form')!;
	const submit = form.querySelector<HTMLButtonElement>('[type=submit]')!;
	const cancel = form.querySelector<HTMLButtonElement>('[type=button]')!;
	const preview = form.querySelector('img')!;
	const status = form.querySelector<HTMLElement>('[role=alert]');
	const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
	const value = (name: string) => field(name).value.trim();
	const photo = field('photo') as HTMLInputElement;
	const selector = field('block');
	let start = 0;
	let end = 0;
	let editing = false;
	let temporary = '';

	const refreshPreview = () => {
		if (temporary) URL.revokeObjectURL(temporary);
		const file = photo.files?.[0];
		temporary = file ? URL.createObjectURL(file) : '';
		const path = value('src');
		preview.hidden = !file && !media.safeParse(path).success;
		if (preview.hidden) preview.removeAttribute('src');
		else preview.src = temporary || dialog.dataset.media + path;
	};
	const refresh = () => {
		form.querySelectorAll<HTMLElement>('[data-for]').forEach(group => {
			group.hidden = !group.dataset.for?.split(' ').includes(selector.value);
			if (group instanceof HTMLFieldSetElement) group.disabled = Boolean(group.hidden);
		});
		showMessage(status, canInsertEmbed(body.value.slice(0, start)) ? null : 'Coloca el cursor dentro de una sección, debajo de un título ## y antes de las preguntas frecuentes.');
		refreshPreview();
	};

	root.querySelector('[data-open-embed]')?.addEventListener('click', () => {
		form.reset();
		const pos = body.selectionStart;
		const from = body.value.slice(0, pos).lastIndexOf('\n') + 1;
		const to = body.value.indexOf('\n', pos);
		const current = parseEmbed(body.value.slice(from, to < 0 ? undefined : to));
		editing = Boolean(current);
		start = current ? from : pos;
		end = current ? (to < 0 ? body.value.length : to) : pos;
		if (!current && body.value.slice(from, to < 0 ? undefined : to).trim().startsWith('## ')) {
			start = end = to < 0 ? body.value.length : to;
		}
		if (current) {
			for (const [name, entry] of Object.entries(embedFields(current))) field(name).value = entry;
		}
		submit.textContent = current ? 'Actualizar bloque' : 'Insertar bloque';
		refresh();
		submit.disabled = !canInsertEmbed(body.value.slice(0, start));
		dialog.showModal();
		dialog.scrollTop = 0;
	});
	selector.addEventListener('change', refresh);
	photo.addEventListener('change', refreshPreview);
	field('src').addEventListener('input', () => {
		photo.value = '';
		refreshPreview();
	});
	cancel.addEventListener('click', () => dialog.close());
	dialog.addEventListener('cancel', event => { if (cancel.disabled) event.preventDefault(); });
	dialog.addEventListener('close', () => { if (temporary) URL.revokeObjectURL(temporary); });
	dialog.addEventListener('keydown', event => {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
			event.preventDefault();
			event.stopPropagation();
			if (!submit.disabled) form.requestSubmit();
		}
	});

	form.addEventListener('submit', async event => {
		event.preventDefault();
		if (submit.disabled) return;
		const kind = selector.value;
		const file = ['figure', 'postcard', 'cover'].includes(kind) ? photo.files?.[0] : undefined;
		if (file && (file.size === 0 || file.size > 4 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
			showMessage(status, 'Elige una imagen JPG, PNG o WebP de hasta 4 MB.');
			return;
		}
		const result = readEmbedFields(value, Boolean(file));
		if (!result.success) {
			const issue = result.error.issues[0];
			const messages: Record<string, string> = {
				src: 'Elige una imagen o indica una ruta válida.', alt: 'Describe la foto en el texto alternativo.',
				choices: 'Completa al menos dos opciones con sus respuestas.', question: 'Escribe la pregunta.',
				source: 'Usa una dirección HTTPS para la imagen.', licenseUrl: 'Usa una dirección HTTPS para la licencia.',
			};
			showMessage(status, messages[String(issue.path[0])] ?? (issue.code === 'custom' ? issue.message : 'Revisa el campo ' + issue.path.join('.')));
			return;
		}
		const block = result.data;
		if (file) {
			const upload = new FormData();
			upload.set('id', id);
			upload.set('image', file);
			submit.disabled = cancel.disabled = true;
			form.querySelectorAll('fieldset').forEach(group => group.disabled = true);
			selector.disabled = true;
			submit.textContent = 'Subiendo…';
			try {
				const response = await actions.guides.uploadBlockImage(upload);
				if (response.error) {
					showMessage(status, actionErrorMessage(response.error));
					return;
				}
				block.src = response.data.imagePath;
			} catch {
				showMessage(status, 'No se pudo subir la foto. Comprueba la conexión e inténtalo otra vez.');
				return;
			} finally {
				submit.disabled = cancel.disabled = selector.disabled = false;
				form.querySelectorAll('fieldset').forEach(group => group.disabled = Boolean(group.hidden));
				submit.textContent = editing ? 'Actualizar bloque' : 'Insertar bloque';
			}
		}
		dialog.close();
		body.setSelectionRange(start, end);
		const prefix = editing || !start || body.value[start - 1] === '\n' ? '' : '\n\n';
		insert(body, prefix + embedMarkdown(block) + (editing ? '' : '\n\n'));
	});
}
