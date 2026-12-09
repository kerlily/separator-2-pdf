import { Input } from '@project/components/ui/input';

/** Nomor WA tanpa 0 di depan; kode negara +62 ditambahkan otomatis. */
export function WaInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <div className="flex">
        <span className="inline-flex items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-sm font-semibold">+62</span>
        <Input
          inputMode="tel"
          className="rounded-l-none"
          placeholder="81234567890"
          maxLength={12}
          value={value}
          onChange={e => onChange(e.target.value.replace(/\D/g, '').replace(/^(62|0)+/, '').slice(0, 12))}
        />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Masukkan nomor WA tanpa angka 0 di depan, contoh: 81234567890</p>
    </div>
  );
}
