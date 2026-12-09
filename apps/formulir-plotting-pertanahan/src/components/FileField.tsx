import { useState } from 'react';
import { useUpload } from 'zitejs/upload';
import { Loader2, Paperclip, UploadCloud, X } from 'lucide-react';
import { toast } from 'sonner';

export type UploadedFile = { url: string; filename: string };

export function FileField({ value, onChange, accept }: { value: UploadedFile[]; onChange: (v: UploadedFile[]) => void; accept?: string }) {
  const { upload } = useUpload();
  const [busy, setBusy] = useState(false);

  const handle = async (files: FileList | null) => {
    if (!files?.length) return;
    const besar = Array.from(files).find(f => f.size > 2 * 1024 * 1024);
    if (besar) return toast.error(`Berkas "${besar.name}" melebihi 2 MB. Perkecil ukurannya lalu unggah lagi.`);
    setBusy(true);
    try {
      const added: UploadedFile[] = [];
      for (const f of Array.from(files)) {
        const { url } = await upload(f);
        added.push({ url, filename: f.name });
      }
      onChange([...value, ...added].slice(-1));
    } catch {
      toast.error('Gagal mengunggah berkas, silakan coba lagi');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-input bg-muted/40 px-4 py-5 text-center text-sm transition hover:border-primary hover:bg-secondary">
        {busy ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> : <UploadCloud className="h-5 w-5 text-primary" />}
        <span className="font-medium">{busy ? 'Mengunggah…' : value.length ? 'Ganti berkas' : 'Klik untuk pilih berkas'}</span>
        <span className="text-xs text-muted-foreground">PDF, JPG, PNG, atau file koordinat (1 berkas, maks. 2 MB)</span>
        <input type="file" accept={accept} className="hidden" disabled={busy} onChange={e => { handle(e.target.files); e.target.value = ''; }} />
      </label>
      {value.map((f, i) => (
        <div key={f.url} className="flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm">
          <Paperclip className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="flex-1 truncate">{f.filename}</span>
          <button type="button" aria-label="Hapus" onClick={() => onChange(value.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
