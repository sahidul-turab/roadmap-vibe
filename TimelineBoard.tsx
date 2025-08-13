'use client';

import { useEffect, useRef, useState } from 'react';
import { Timeline } from 'vis-timeline/standalone';
import 'vis-timeline/styles/vis-timeline-graph2d.min.css';
import { v4 as uuid } from 'uuid';

type GroupId = 'Deployment' | 'QA' | 'Development' | 'Design' | 'Strategy';
type Kind = 'Engagement' | 'Conversion' | 'Optimization' | 'Strategic';

type RoadmapItem = {
  id: string;
  content: string;
  start: string;   // ISO
  end: string;     // ISO
  group: GroupId;
  kind: Kind;
  color: string;   // hex
};

const DEFAULTS: RoadmapItem[] = [
  { id: uuid(), content: 'Portal revamp V1', start: iso(2025,8,18), end: iso(2025,8,31), group:'Development', kind:'Optimization', color:'#22c55e' },
  { id: uuid(), content: 'Website nav fix', start: iso(2025,9,7), end: iso(2025,9,12), group:'Deployment', kind:'Conversion', color:'#ec4899' },
  { id: uuid(), content: 'Model test marking', start: iso(2025,9,14), end: iso(2025,9,21), group:'QA', kind:'Engagement', color:'#3b82f6' }
];

function iso(y:number, m:number, d:number) { // month is 1-12
  return new Date(y, m-1, d).toISOString();
}

const GROUPS: GroupId[] = ['Deployment','QA','Development','Design','Strategy'];
const KIND_COLORS: Record<Kind, string> = {
  Engagement: '#3b82f6',
  Conversion: '#f59e0b',
  Optimization: '#22c55e',
  Strategic: '#ec4899'
};

export default function TimelineBoard() {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<any>(null);
  const [items, setItems] = useState<RoadmapItem[]>([]);
  const [form, setForm] = useState<Partial<RoadmapItem>>({
    content: '',
    start: new Date().toISOString().slice(0,10),
    end: new Date(Date.now()+86400000*5).toISOString().slice(0,10),
    group: 'Development',
    kind: 'Optimization',
    color: KIND_COLORS['Optimization']
  });

  // load from storage
  useEffect(() => {
    const saved = localStorage.getItem('roadmap-items-v1');
    if (saved) {
      try { setItems(JSON.parse(saved)); }
      catch { setItems(DEFAULTS); }
    } else {
      setItems(DEFAULTS);
    }
  }, []);

  // persist
  useEffect(() => {
    localStorage.setItem('roadmap-items-v1', JSON.stringify(items));
  }, [items]);

  // boot timeline
  useEffect(() => {
    if (!containerRef.current) return;
    if (timelineRef.current) timelineRef.current.destroy();

    const groups = GROUPS.map((g, idx) => ({ id: g, content: g }));
    const visItems = new (require('vis-data').DataSet)(
      items.map(it => ({
        id: it.id,
        content: it.content,
        start: it.start,
        end: it.end,
        group: it.group,
        style: `background:${it.color}; border-color:${it.color}; color:#0b1020;`,
        type: 'range'
      }))
    );

    const options = {
      stack: true,
      orientation: 'top',
      editable: {
        add: false,
        updateTime: true,   // drag left/right to move
        updateGroup: true,  // drag to other lane
        remove: true,
        overrideItems: false
      },
      margin: { item: 8, axis: 24 },
      zoomMin: 1000 * 60 * 60 * 24 * 2,        // 2 days
      zoomMax: 1000 * 60 * 60 * 24 * 365 * 2,  // 2 years
      multiselect: true,
      selectable: true,
      minHeight: 480,
      maxHeight: 640,
      start: new Date(new Date().getFullYear(), 6, 1),
      end: new Date(new Date().getFullYear(), 11, 31)
    };

    const tl = new Timeline(containerRef.current, visItems, groups, options);
    timelineRef.current = tl;

    // update local state on changes from drag/resize/move/remove
    tl.on('changed', () => {
      const updated = visItems.get().map((v:any) => {
        const orig = items.find(i => i.id === v.id)!;
        return {
          id: v.id,
          content: v.content,
          start: new Date(v.start).toISOString(),
          end: new Date(v.end).toISOString(),
          group: v.group,
          kind: (orig?.kind ?? 'Optimization') as Kind,
          color: orig?.color ?? '#22c55e'
        } as RoadmapItem;
      });
      setItems(updated);
    });

    tl.on('remove', (props:any) => {
      const ids = Array.isArray(props.items) ? props.items : [props.items];
      setItems(prev => prev.filter(p => !ids.includes(p.id)));
    });

    return () => { tl.destroy(); };
  }, [items]);

  function addItem() {
    if (!form.content || !form.start || !form.end) return alert('Please fill Title, Start and End');
    const startIso = new Date(form.start as string).toISOString();
    const endIso = new Date(form.end as string).toISOString();
    const it: RoadmapItem = {
      id: uuid(),
      content: form.content as string,
      start: startIso,
      end: endIso,
      group: form.group as GroupId,
      kind: form.kind as Kind,
      color: (form.color as string) || KIND_COLORS[form.kind as Kind]
    };
    setItems(prev => [...prev, it]);
    setForm(f => ({...f, content:''}));
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'roadmap.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJSON(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const arr = JSON.parse(String(reader.result));
        if (Array.isArray(arr)) setItems(arr);
      } catch {
        alert('Invalid JSON file');
      }
    };
    reader.readAsText(file);
  }

  function resetAll() {
    if (confirm('Reset to empty roadmap?')) setItems([]);
  }

  return (
    <div className="container">
      <div className="header">
        <h1>Roadmap Vibe — Drag • Resize • Plan</h1>
        <div className="toolbar">
          <button onClick={exportJSON}>Export JSON</button>
          <label style={{display:'inline-flex', alignItems:'center', gap:8}}>
            <span style={{fontSize:12, opacity:.8}}>Import JSON</span>
            <input onChange={importJSON} type="file" accept="application/json" style={{ width: 180 }} />
          </label>
          <button onClick={resetAll}>Reset</button>
        </div>
      </div>

      <div className="legend">
        <span className="badge" style={{background:'#12224a'}}>Legend:</span>
        {(['Engagement','Conversion','Optimization','Strategic'] as Kind[]).map(k => (
          <span key={k} className="badge" style={{ background: KIND_COLORS[k], color:'#0b1020' }}>{k}</span>
        ))}
      </div>

      <div className="grid">
        <div className="card">
          <h3>Add Activity</h3>
          <label>Title</label>
          <input
            placeholder="e.g., App practice quiz after live class"
            value={form.content||''}
            onChange={e => setForm(prev => ({...prev, content: e.target.value}))}
          />
          <label>Start date</label>
          <input
            type="date"
            value={String(form.start).slice(0,10)}
            onChange={e => setForm(prev => ({...prev, start: e.target.value}))}
          />
          <label>End date</label>
          <input
            type="date"
            value={String(form.end).slice(0,10)}
            onChange={e => setForm(prev => ({...prev, end: e.target.value}))}
          />
          <label>Lane</label>
          <select value={form.group} onChange={e => setForm(p => ({...p, group: e.target.value as GroupId}))}>
            {GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
          <label>Kind (color)</label>
          <select
            value={form.kind}
            onChange={e => setForm(p => ({...p, kind: e.target.value as Kind, color: KIND_COLORS[e.target.value as Kind]}))}
          >
            {(['Engagement','Conversion','Optimization','Strategic'] as Kind[]).map(k => <option key={k} value={k}>{k}</option>)}
          </select>
          <label>Custom color (optional)</label>
          <input type="color" value={form.color as string} onChange={e => setForm(p => ({...p, color: e.target.value}))} />
          <div style={{marginTop:12, display:'flex', gap:8}}>
            <button onClick={addItem}>Add</button>
          </div>
          <p><small>Tip: Drag items horizontally to reschedule, vertically to move lanes, and drag edges to change duration. Press Delete to remove selected.</small></p>
        </div>

        <div className="card">
          <div ref={containerRef} style={{ width:'100%', height: '520px' }} />
        </div>
      </div>

      <footer>Built with Next.js + vis-timeline. Data saves in your browser automatically.</footer>
    </div>
  );
}
