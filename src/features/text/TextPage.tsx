import { useState } from 'react';
import { useStudio } from '../../app/store';
import { pollinationsChat } from '../../providers/pollinations';
import { Badge, Button, Card, Field, Select, TextArea } from '../../ui/kit';

type Mode = 'caption' | 'rewrite' | 'shorten' | 'titles' | 'visual';

const MODES: { value: Mode; label: string; hint: string }[] = [
  { value: 'caption', label: 'كابشن + هاشتاجات', hint: 'منشور جاهز لإنستجرام/فيسبوك' },
  { value: 'rewrite', label: 'إعادة صياغة', hint: 'نفس المعنى بأسلوب أنضف' },
  { value: 'shorten', label: 'تكثيف', hint: 'نفس الفكرة في سطرين' },
  { value: 'titles', label: 'عناوين مقترحة', hint: 'خمس عناوين لفصل أو رواية' },
  { value: 'visual', label: 'برومبت بصري', hint: 'وصف إنجليزي لمشهد تبعته لنموذج الصور' },
];

const SYSTEM: Record<Mode, string> = {
  caption: 'أنت كاتب محتوى عربي لروائي. اكتب كابشن قصير جذاب (٣ أسطر كحد أقصى) بلغة فصيحة بسيطة، وبعده ٥ هاشتاجات مناسبة. من غير مقدمات ولا شرح.',
  rewrite: 'أعد صياغة النص التالي بنفس المعنى وبأسلوب عربي فصيح أنضف وأقوى. رجّع النص بس من غير تعليق.',
  shorten: 'لخّص النص التالي في سطرين كحد أقصى، بنفس روحه. رجّع النص بس.',
  titles: 'اقترح ٥ عناوين قصيرة جذابة بالعربي للفكرة التالية، كل عنوان في سطر، من غير ترقيم ولا شرح.',
  visual: 'حوّل الفكرة التالية إلى وصف بصري واحد بالإنجليزي (مكان، شخص، إضاءة، مزاج) جاهز لنموذج توليد صور، من غير نص داخل الصورة. رجّع الوصف بس.',
};

export function TextPage() {
  const { notify } = useStudio();
  const [mode, setMode] = useState<Mode>('caption');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [busy, setBusy] = useState(false);

  async function run() {
    if (input.trim().length < 4) {
      notify('اكتب النص أو الفكرة الأول', 'error');
      return;
    }
    setBusy(true);
    try {
      const text = await pollinationsChat(
        [
          { role: 'system', content: SYSTEM[mode] },
          { role: 'user', content: input },
        ],
        false,
      );
      setOutput(text.trim());
    } catch (error) {
      notify(`تعذّر تشغيل النموذج: ${(error as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(output);
      notify('اتنسخ', 'ok');
    } catch {
      notify('المتصفح منع النسخ التلقائي — حدّد النص وانسخه يدوي', 'error');
    }
  }

  const active = MODES.find((item) => item.value === mode);

  return (
    <div>
      <header className="page-head">
        <h1 className="page-title">النصوص</h1>
        <p className="page-sub">كابشن، إعادة صياغة، عناوين، أو برومبت بصري — بنفس النموذج المجاني.</p>
      </header>

      <Card title="اكتب أو الصق" hint={active?.hint}>
        <div className="grid-2">
          <Field label="نوع المطلوب">
            <Select value={mode} onChange={setMode} options={MODES.map(({ value, label }) => ({ value, label }))} />
          </Field>
        </div>
        <Field label="النص">
          <TextArea value={input} onChange={setInput} rows={5} placeholder="فكرة، مقطع من رواية، أو منشور قديم…" />
        </Field>
        <Button variant="primary" loading={busy} onClick={run}>
          شغّل
        </Button>
      </Card>

      {output && (
        <Card
          title="النتيجة"
          actions={
            <>
              <Button variant="ghost" onClick={copy}>
                انسخ
              </Button>
              <Badge tone="muted">{output.split(/\s+/).length} كلمة</Badge>
            </>
          }
        >
          <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.9 }}>{output}</p>
        </Card>
      )}
    </div>
  );
}
