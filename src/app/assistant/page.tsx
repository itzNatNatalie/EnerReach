'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Bot, Send, BookOpen, Sun, MapPin } from 'lucide-react';
import { useApp } from '@/components/provider';
import { PageHead, Notice } from '@/components/common';
import { Button } from '@/components/ui/button';
import { recommend } from '@/domain/scoring';
type Message = {
  role: 'user' | 'assistant';
  text: string;
  links?: { label: string; href: string }[];
};
export default function Assistant() {
  const { t, communities } = useApp();
  const [input, setInput] = useState(''),
    [messages, setMessages] = useState<Message[]>([]);
  function ask(text: string) {
    if (!text.trim()) return;
    const q = text.toLowerCase();
    let answer: Message;
    const community = communities.find((c) => q.includes(c.name.toLowerCase()));
    if (community) {
      const options = recommend(community);
      const r = options.find((option) => option.category === 'source-indicated') ?? options.find((option) => option.category === 'possible');
      answer = {
        role: 'assistant',
        text: t(
          `${community.isDemo ? 'DEMO scenario. ' : ''}${community.name}: ${r ? `${r.technology} is a ${r.category === 'source-indicated' ? 'RE2-indicated' : 'possible'} option` : 'no RE2 system option is linked'}. This is categorical 2022 source screening, not a measured feasibility result. A site survey is needed.`,
          `${community.isDemo ? 'Senario DEMO. ' : ''}${community.name}: ${r ? `${r.technology} ialah pilihan ${r.category === 'source-indicated' ? 'ditunjukkan RE2' : 'berpotensi'}` : 'tiada pilihan sistem RE2 dipautkan'}. Ini saringan kategori sumber 2022, bukan hasil kebolehlaksanaan terukur. Tinjauan tapak diperlukan.`,
        ),
        links: [
          {
            label: t('Community source record', 'Rekod sumber komuniti'),
            href: `/community/?id=${community.id}`,
          },
          {
            label: t('Screening & missing inputs', 'Saringan & input tiada'),
            href: `/recommendations/?id=${community.id}`,
          },
        ],
      };
    } else if (/solar|suria|panel/.test(q)) {
      answer = {
        role: 'assistant',
        text: t(
          'Solar PV converts sunlight into electricity. Suitability depends on measured sunlight, shading, daily and peak loads, land or roof conditions, storage requirements and maintenance. EnerReach compares these as a preliminary screening; it cannot certify a design or quote installation prices.',
          'PV suria menukarkan cahaya matahari kepada elektrik. Kesesuaian bergantung pada cahaya matahari diukur, teduhan, beban harian dan puncak, keadaan tanah atau bumbung, penyimpanan dan penyelenggaraan. EnerReach menyediakan saringan awal; ia tidak memperakui reka bentuk atau memberikan harga pemasangan.',
        ),
        links: [
          { label: t('Recommendation methodology', 'Metodologi cadangan'), href: '/sources/' },
        ],
      };
    } else if (/hydro|hidro|water|air sungai/.test(q)) {
      answer = {
        role: 'assistant',
        text: t(
          'Micro-hydro needs measured head and reliable dry-season flow, plus environmental and water-use review. A river on a map is not proof of a feasible project. Hybrid systems need evidence for both resources.',
          'Mikro hidro memerlukan turus diukur dan aliran musim kering stabil, serta semakan alam sekitar dan penggunaan air. Sungai pada peta bukan bukti projek boleh dilaksanakan. Sistem hibrid memerlukan bukti kedua-dua sumber.',
        ),
        links: [
          { label: t('Explore assessed communities', 'Teroka komuniti dinilai'), href: '/map/' },
        ],
      };
    } else if (/report|lapor|outage|gangguan/.test(q)) {
      answer = {
        role: 'assistant',
        text: t(
          'Use Community reporting to describe electricity access and outages. Drafts save locally, including offline. Demo submissions stay on your device. Live submissions are unavailable in this public edition.',
          'Gunakan Pelaporan komuniti untuk menghuraikan akses elektrik dan gangguan. Draf disimpan setempat, termasuk di luar talian. Penyerahan demo kekal pada peranti anda. Penyerahan langsung tidak tersedia dalam edisi awam ini.',
        ),
        links: [{ label: t('Report an issue', 'Laporkan isu'), href: '/report/' }],
      };
    } else if (/cost|price|harga|kos|impact|impak/.test(q)) {
      answer = {
        role: 'assistant',
        text: t(
          'EnerReach does not invent installation prices or impact totals. The scenario calculator needs your documented unit cost and displaced-energy emissions baseline. Projected results are separate from verified project outcomes.',
          'EnerReach tidak mereka harga pemasangan atau jumlah impak. Kalkulator senario memerlukan kos unit berdokumen dan garis dasar pelepasan tenaga diganti. Hasil unjuran berasingan daripada hasil projek disahkan.',
        ),
        links: [{ label: t('Impact dashboard', 'Papan pemuka impak'), href: '/impact/' }],
      };
    } else if (/data|statisti|source|sumber|electricity|elektrik/.test(q)) {
      answer = {
        role: 'assistant',
        text: t(
          'Sabah RE2 published village point layers in 2022, including access challenge classifications and some community profiles. These are historical research records, not current verified electricity measurements. DOSM household access estimates are district-level and cannot establish village access. View each source in Data & transparency.',
          'Sabah RE2 menerbitkan lapisan titik kampung pada 2022, termasuk pengelasan cabaran akses dan beberapa profil komuniti. Ini rekod penyelidikan sejarah, bukan ukuran elektrik semasa yang disahkan. Anggaran akses isi rumah DOSM di peringkat daerah dan tidak menentukan akses kampung. Lihat setiap sumber dalam Data & ketelusan.',
        ),
        links: [
          {
            label: 'DOSM • Household amenities',
            href: 'https://data.gov.my/data-catalogue/hh_access_amenities',
          },
          { label: t('Data provenance', 'Asal data'), href: '/sources/' },
        ],
      };
    } else {
      const found = communities.filter((c) =>
        `${c.name} ${c.district} ${c.state}`.toLowerCase().includes(q),
      );
      answer = {
        role: 'assistant',
        text: found.length
          ? t(
              'Matching community records are linked below. Demo records are synthetic.',
              'Rekod komuniti sepadan dipautkan di bawah. Rekod demo ialah sintetik.',
            )
          : t(
              'I’m the offline-ready FAQ and record-search assistant. Ask about solar, micro-hydro, reporting, data sources, or a community by name. I don’t have a connected generative AI model and won’t guess facts outside these records.',
              'Saya pembantu FAQ dan carian rekod yang sedia di luar talian. Tanya tentang suria, mikro hidro, pelaporan, sumber data atau nama komuniti. Tiada model AI generatif disambungkan dan saya tidak akan meneka fakta di luar rekod ini.',
            ),
        links: found.map((c) => ({ label: c.name, href: `/community/?id=${c.id}` })),
      };
    }
    setMessages((m) => [...m, { role: 'user', text }, answer]);
    setInput('');
  }
  return (
    <>
      <PageHead
        eyebrow={t('A LITTLE GUIDANCE GOES A LONG WAY', 'PANDUAN KECIL MEMBAWA PERUBAHAN')}
        title={t('Your energy companion', 'Rakan tenaga anda')}
        description={t(
          'Find understandable answers and the records behind them.',
          'Temui jawapan mudah difahami dan rekod di sebaliknya.',
        )}
      />
      <Notice>
        {t(
          'FAQ & search mode • No generative AI service connected. Answers use curated guidance and the current workspace’s records.',
          'Mod FAQ & carian • Tiada perkhidmatan AI generatif disambungkan. Jawapan menggunakan panduan terpilih dan rekod ruang semasa.',
        )}
      </Notice>
      <section className="panel chat-panel">
        <div className="chat-intro">
          <div className="assistant-orb">
            <Bot size={35} />
          </div>
          <h2>{t('Hello. Let’s make energy clearer.', 'Helo. Mari memahami tenaga.')}</h2>
          <p>
            {t(
              'Explore possibilities, understand the data, or find your next step.',
              'Teroka kemungkinan, fahami data atau cari langkah seterusnya.',
            )}
          </p>
          <div className="suggestion-grid">
            {[
              [Sun, t('How does solar suitability work?', 'Bagaimana kesesuaian suria dinilai?')],
              [BookOpen, t('Where does the data come from?', 'Dari mana sumber data?')],
              [MapPin, t('How do I report outages?', 'Bagaimana melaporkan gangguan?')],
            ].map(([Icon, label]) => {
              const I = Icon as typeof Sun;
              return (
                <button key={label as string} onClick={() => ask(label as string)}>
                  <I size={18} />
                  {label as string}
                </button>
              );
            })}
          </div>
        </div>
        <div className="messages" aria-live="polite" aria-relevant="additions">
          {messages.map((m, i) => (
            <article key={i} className={`message ${m.role}`}>
              <strong>{m.role === 'assistant' ? 'EnerReach' : t('You', 'Anda')}</strong>
              <p>{m.text}</p>
              {m.links?.map((l) => (
                <Link className="source-link" key={l.href} href={l.href}>
                  {l.label}
                </Link>
              ))}
            </article>
          ))}
        </div>
        <form
          className="chat-input"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <label className="sr-only" htmlFor="question">
            {t('Your question', 'Soalan anda')}
          </label>
          <input
            id="question"
            value={input}
            maxLength={1000}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('Ask about community energy…', 'Tanya tentang tenaga komuniti…')}
          />
          <Button
            type="submit"
            disabled={!input.trim()}
            aria-label={t('Send question', 'Hantar soalan')}
          >
            <Send size={19} />
          </Button>
        </form>
        <p className="chat-foot">
          {t(
            'English & Bahasa Malaysia • Guidance, not engineering advice',
            'English & Bahasa Malaysia • Panduan, bukan nasihat kejuruteraan',
          )}
        </p>
      </section>
    </>
  );
}
