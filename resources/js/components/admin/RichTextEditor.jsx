import React, { useEffect, useRef, useState } from 'react';
import { Bold, ImagePlus, ImageMinus, Italic, Link, List, ListOrdered, Quote, Scaling, Type } from 'lucide-react';
import { uploadAdminImage } from '../../services/api';

const tools = [
    { command: 'bold', label: 'Tebal', icon: Bold },
    { command: 'italic', label: 'Miring', icon: Italic },
    { command: 'insertUnorderedList', label: 'Daftar', icon: List },
    { command: 'insertOrderedList', label: 'Daftar bernomor', icon: ListOrdered },
    { command: 'formatBlock', value: 'blockquote', label: 'Kutipan', icon: Quote },
];

export default function RichTextEditor({ value, onChange, token }) {
    const editorRef = useRef(null);
    const imageInputRef = useRef(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [selectedImage, setSelectedImage] = useState(null);

    useEffect(() => {
        if (editorRef.current && editorRef.current.innerHTML !== value) {
            editorRef.current.innerHTML = value || '';
        }
    }, [value]);

    const focusEditor = () => editorRef.current?.focus();
    const emitChange = () => onChange(editorRef.current?.innerHTML || '');

    const handleEditorClick = (event) => {
        if (event.target instanceof HTMLImageElement) {
            setSelectedImage(event.target);
        } else {
            setSelectedImage(null);
        }
    };

    const resizeImage = (width) => {
        if (!selectedImage) {
            return;
        }

        if (width && width !== 'original') {
            selectedImage.setAttribute('width', width);
        } else {
            selectedImage.removeAttribute('width');
        }

        emitChange();
    };

    const removeImage = () => {
        if (!selectedImage) {
            return;
        }

        selectedImage.parentNode?.removeChild(selectedImage);
        setSelectedImage(null);
        emitChange();
    };

    const runCommand = (command, commandValue = null) => {
        focusEditor();
        document.execCommand(command, false, commandValue);
        emitChange();
    };

    const addLink = () => {
        const url = window.prompt('Masukkan URL tautan');

        if (url) {
            runCommand('createLink', url);
        }
    };

    const handleImageUpload = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';

        if (!file) {
            return;
        }

        setUploading(true);
        setError('');

        try {
            const result = await uploadAdminImage(token, file);
            focusEditor();
            document.execCommand('insertImage', false, result.url);
            emitChange();
        } catch (exception) {
            setError(exception.message || 'Gambar gagal diunggah.');
        } finally {
            setUploading(false);
        }
    };

    return <div className="overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-50">
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 p-2">
            <select aria-label="Gaya teks" defaultValue="p" onChange={(event) => runCommand('formatBlock', event.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-600"><option value="p">Paragraf</option><option value="h2">Judul 2</option><option value="h3">Judul 3</option><option value="h4">Judul 4</option></select>
            {tools.map(({ command, value: commandValue, label, icon: Icon }) => <button type="button" key={label} onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand(command, commandValue)} title={label} aria-label={label} className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-100 hover:text-blue-700"><Icon className="size-4" /></button>)}
            <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={addLink} title="Tautan" aria-label="Tautan" className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-100 hover:text-blue-700"><Link className="size-4" /></button>
            <button type="button" onClick={() => imageInputRef.current?.click()} disabled={uploading} title="Sisipkan gambar" aria-label="Sisipkan gambar" className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-100 hover:text-blue-700 disabled:opacity-50"><ImagePlus className="size-4" /></button>
            <span className="mx-1 h-5 w-px bg-slate-200" />
            <Scaling className="ml-1 size-4 text-slate-400" />
            <select aria-label="Ukuran gambar" defaultValue="" disabled={!selectedImage} onChange={(event) => resizeImage(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"><option value="">Ukuran gambar</option><option value="25%">Kecil (25%)</option><option value="50%">Sedang (50%)</option><option value="75%">Besar (75%)</option><option value="100%">Lebar penuh</option><option value="original">Ukuran asli</option></select>
            <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={removeImage} disabled={!selectedImage} title="Hapus gambar terpilih" aria-label="Hapus gambar terpilih" className="rounded-lg p-2 text-slate-500 transition hover:bg-red-100 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"><ImageMinus className="size-4" /></button>
            <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} className="hidden" />
            {uploading && <span className="ml-2 text-xs text-slate-400">Mengunggah gambar...</span>}
        </div>
        <div ref={editorRef} contentEditable role="textbox" aria-multiline="true" aria-label="Isi artikel" data-placeholder="Tulis isi artikel di sini..." onClick={handleEditorClick} onInput={emitChange} suppressContentEditableWarning className="min-h-64 p-4 text-sm leading-7 text-slate-700 outline-none empty:before:pointer-events-none empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)] [&_img]:my-3 [&_img]:cursor-pointer [&_img]:rounded-lg [&_img]:outline-2 [&_img]:outline-blue-500" />
        {error && <p className="border-t border-red-100 bg-red-50 px-4 py-2 text-xs text-red-700">{error}</p>}
        <p className="flex items-center gap-1 border-t border-slate-100 px-4 py-2 text-xs text-slate-400"><Type className="size-3.5" />Gunakan toolbar untuk memformat artikel tanpa menulis kode HTML.</p>
    </div>;
}
