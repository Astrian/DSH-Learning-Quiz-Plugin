/** Browser half of the learning quiz card: renders one question at a time, shows explanations after checking, then advances. */
window.__ModuleLoader__.load({
  id: '@local/dsh-learning-quiz',
  factory(require) {
    const React = require('react');
    const { useState, useMemo, useEffect, useRef } = React;
    const h = React.createElement;

    const CSS = [
      '.dshq-root{--q-brand:var(--dsw-alias-brand-primary,#4f46e5);--q-ok:var(--dsw-alias-state-success-primary,#10b981);--q-err:var(--dsw-alias-state-error-primary,#ef4444);--q-fg:var(--dsw-alias-label-primary,#18181b);--q-muted:var(--dsw-alias-label-secondary,#71717a);--q-inv:var(--dsw-alias-label-primary-inverted,#ffffff);--q-border:var(--dsw-alias-border-l1,rgba(128,128,128,.22));--q-bg1:var(--dsw-alias-bg-layer-1,rgba(128,128,128,.04));--q-bg2:var(--dsw-alias-bg-layer-2,rgba(128,128,128,.09));display:flex;flex-direction:column;gap:14px;padding:1rem;font-size:14px;line-height:1.55;color:var(--q-fg)}',
      '.dshq-header{display:flex;flex-direction:column;gap:10px}',
      '.dshq-topbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
      '.dshq-badges{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}',
      '.dshq-pill{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:600;line-height:1.4;border:1px solid var(--q-border);background:var(--q-bg1);color:var(--q-muted);white-space:nowrap}',
      '.dshq-pill-group{color:var(--q-brand);border-color:color-mix(in srgb,var(--q-brand) 30%,var(--q-border));background:color-mix(in srgb,var(--q-brand) 9%,transparent);max-width:220px;overflow:hidden;text-overflow:ellipsis}',
      '.dshq-pill-multi{color:var(--q-fg);background:var(--q-bg2)}',
      '.dshq-pill-score{color:var(--q-fg);font-variant-numeric:tabular-nums;background:var(--q-bg2)}',
      '.dshq-track{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:5px;width:100%}',
      '.dshq-seg{appearance:none;height:6px;padding:0;border:none;border-radius:999px;background:color-mix(in srgb,var(--q-fg) 12%,transparent);cursor:pointer;transition:transform .14s ease,background-color .18s ease,opacity .18s ease}',
      '.dshq-seg:hover{transform:scaleY(1.35)}',
      '.dshq-seg[data-active="true"]{background:var(--q-brand);box-shadow:0 0 0 2px color-mix(in srgb,var(--q-brand) 24%,transparent)}',
      '.dshq-seg[data-state="correct"]{background:var(--q-ok)}',
      '.dshq-seg[data-state="wrong"]{background:var(--q-err)}',
      '.dshq-seg[data-active="true"][data-state="correct"]{box-shadow:0 0 0 2px color-mix(in srgb,var(--q-ok) 30%,transparent)}',
      '.dshq-seg[data-active="true"][data-state="wrong"]{box-shadow:0 0 0 2px color-mix(in srgb,var(--q-err) 30%,transparent)}',
      '.dshq-stage{display:flex;flex-direction:column;gap:12px}',
      '.dshq-prompt{font-size:15.5px;font-weight:650;line-height:1.5;letter-spacing:-0.01em;color:var(--q-fg);margin:2px 0}',
      '.dshq-qnum{color:var(--q-muted);font-weight:600;margin-right:6px;font-variant-numeric:tabular-nums}',
      '.dshq-options{display:flex;flex-direction:column;gap:8px}',
      '.dshq-card{--q-tone:#6366f1;border-radius:12px;border:1.5px solid var(--q-border);background:var(--q-bg1);box-shadow:0 1px 2px rgba(0,0,0,.03);overflow:hidden;transition:border-color .15s ease,background-color .15s ease,box-shadow .15s ease,opacity .15s ease}',
      '.dshq-card[data-tone="0"]{--q-tone:#e11d48}',
      '.dshq-card[data-tone="1"]{--q-tone:#0284c7}',
      '.dshq-card[data-tone="2"]{--q-tone:#d97706}',
      '.dshq-card[data-tone="3"]{--q-tone:#0d9488}',
      '.dshq-card[data-interactive="true"]:hover{border-color:color-mix(in srgb,var(--q-tone) 55%,var(--q-border));background:color-mix(in srgb,var(--q-tone) 4%,var(--q-bg1));box-shadow:0 3px 8px rgba(0,0,0,.05)}',
      '.dshq-card[data-selected="true"]{border-color:var(--q-brand);background:color-mix(in srgb,var(--q-brand) 7%,var(--q-bg1));box-shadow:0 0 0 1px color-mix(in srgb,var(--q-brand) 25%,transparent)}',
      '.dshq-card[data-verdict="correct"]{border-color:color-mix(in srgb,var(--q-ok) 72%,var(--q-border));background:color-mix(in srgb,var(--q-ok) 8%,var(--q-bg1));box-shadow:none}',
      '.dshq-card[data-verdict="wrong"]{border-color:color-mix(in srgb,var(--q-err) 72%,var(--q-border));background:color-mix(in srgb,var(--q-err) 7%,var(--q-bg1));box-shadow:none}',
      '.dshq-card[data-verdict="neutral"]{opacity:.8}',
      '.dshq-opt-btn{appearance:none;display:flex;align-items:flex-start;gap:10px;width:100%;padding:11px 13px;border:none;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:transform .08s ease}',
      '.dshq-opt-btn:not(:disabled):active{transform:translateY(1px)}',
      '.dshq-opt-btn:disabled{cursor:default}',
      '.dshq-keycap{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;padding:0 6px;border-radius:8px;font-size:12px;font-weight:750;line-height:1;color:var(--q-tone);background:color-mix(in srgb,var(--q-tone) 13%,var(--q-bg2));border:1px solid color-mix(in srgb,var(--q-tone) 28%,transparent);transition:background-color .15s ease,color .15s ease,border-color .15s ease}',
      '.dshq-card[data-selected="true"] .dshq-keycap{background:var(--q-brand);border-color:var(--q-brand);color:var(--q-inv)}',
      '.dshq-card[data-verdict="correct"] .dshq-keycap{background:color-mix(in srgb,var(--q-ok) 18%,var(--q-bg2));border-color:color-mix(in srgb,var(--q-ok) 50%,transparent);color:color-mix(in srgb,var(--q-fg) 55%,var(--q-ok))}',
      '.dshq-card[data-verdict="wrong"] .dshq-keycap{background:color-mix(in srgb,var(--q-err) 18%,var(--q-bg2));border-color:color-mix(in srgb,var(--q-err) 50%,transparent);color:color-mix(in srgb,var(--q-fg) 55%,var(--q-err))}',
      '.dshq-card[data-verdict="neutral"] .dshq-keycap{color:var(--q-muted);background:var(--q-bg2);border-color:var(--q-border)}',
      '.dshq-opt-label{flex:1 1 auto;padding-top:2px;font-weight:500;word-break:break-word}',
      '.dshq-card[data-verdict="correct"] .dshq-opt-label{font-weight:600}',
      '.dshq-indicator{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;margin-top:3px;color:var(--q-muted)}',
      '.dshq-radio,.dshq-check{width:18px;height:18px;border:1.5px solid color-mix(in srgb,var(--q-fg) 26%,transparent);background:transparent;display:inline-flex;align-items:center;justify-content:center;transition:all .14s ease}',
      '.dshq-radio{border-radius:999px}',
      '.dshq-check{border-radius:5px}',
      '.dshq-card[data-selected="true"] .dshq-radio,.dshq-card[data-selected="true"] .dshq-check{border-color:var(--q-brand);background:var(--q-brand);color:var(--q-inv)}',
      '.dshq-radio-dot{width:7px;height:7px;border-radius:999px;background:currentColor}',
      '.dshq-icon-ok{color:var(--q-ok)}',
      '.dshq-icon-err{color:var(--q-err)}',
      '.dshq-exp{margin:0 13px 11px 49px;padding-top:8px;border-top:1px dashed color-mix(in srgb,var(--q-fg) 14%,transparent);font-size:13px;line-height:1.55;color:var(--q-muted)}',
      '.dshq-card[data-verdict="correct"] .dshq-exp{color:color-mix(in srgb,var(--q-fg) 84%,var(--q-ok))}',
      '.dshq-card[data-verdict="wrong"] .dshq-exp{color:color-mix(in srgb,var(--q-fg) 84%,var(--q-err))}',
      '.dshq-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--q-border)}',
      '.dshq-footer-left,.dshq-footer-right{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.dshq-verdict{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12.5px;font-weight:650}',
      '.dshq-verdict[data-correct="true"]{color:color-mix(in srgb,var(--q-fg) 60%,var(--q-ok));background:color-mix(in srgb,var(--q-ok) 12%,transparent)}',
      '.dshq-verdict[data-correct="false"]{color:color-mix(in srgb,var(--q-fg) 60%,var(--q-err));background:color-mix(in srgb,var(--q-err) 12%,transparent)}',
      '.dshq-sel-hint{font-size:12.5px;color:var(--q-muted)}',
      '.dshq-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 14px;border-radius:10px;border:1px solid transparent;font:inherit;font-size:13px;font-weight:600;line-height:1.25;cursor:pointer;transition:background-color .14s ease,border-color .14s ease,transform .08s ease,opacity .14s ease}',
      '.dshq-btn:not(:disabled):active{transform:translateY(1px)}',
      '.dshq-btn:disabled{opacity:.45;cursor:default}',
      '.dshq-btn-primary{background:var(--q-brand);color:var(--q-inv);box-shadow:0 1px 2px rgba(0,0,0,.08)}',
      '.dshq-btn-primary:not(:disabled):hover{background:color-mix(in srgb,var(--q-brand) 88%,#000)}',
      '.dshq-btn-ghost{background:var(--q-bg1);border-color:var(--q-border);color:var(--q-fg)}',
      '.dshq-btn-ghost:not(:disabled):hover{background:var(--q-bg2)}',
      '.dshq-error{display:flex;align-items:center;gap:6px;padding:8px 11px;border-radius:10px;border:1px solid color-mix(in srgb,var(--q-err) 40%,var(--q-border));background:color-mix(in srgb,var(--q-err) 9%,transparent);color:var(--q-err);font-size:12.5px}',
      '.dshq-summary-hero{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:16px;border-radius:14px;border:1px solid var(--q-border);background:linear-gradient(135deg,color-mix(in srgb,var(--q-brand) 8%,var(--q-bg1)),var(--q-bg1))}',
      '.dshq-hero-main{display:flex;align-items:center;gap:14px;min-width:0}',
      '.dshq-ring-wrap{position:relative;width:54px;height:54px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center}',
      '.dshq-ring-pct{position:absolute;font-size:12px;font-weight:750;font-variant-numeric:tabular-nums;color:var(--q-fg)}',
      '.dshq-hero-text{display:flex;flex-direction:column;gap:2px}',
      '.dshq-summary-score{font-size:18px;font-weight:750;letter-spacing:-0.01em;font-variant-numeric:tabular-nums}',
      '.dshq-summary-note{font-size:13px;color:var(--q-muted)}',
      '.dshq-breakdown{display:flex;flex-direction:column;gap:6px}',
      '.dshq-row-btn{appearance:none;display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:9px 12px;border-radius:10px;border:1px solid var(--q-border);background:var(--q-bg1);color:var(--q-fg);font:inherit;font-size:13px;text-align:left;cursor:pointer;transition:background-color .14s ease,border-color .14s ease}',
      '.dshq-row-btn:hover{background:var(--q-bg2);border-color:color-mix(in srgb,var(--q-brand) 40%,var(--q-border))}',
      '.dshq-row-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}',
      '.dshq-row-num{color:var(--q-muted);font-weight:650;margin-right:7px;font-variant-numeric:tabular-nums}',
      '.dshq-spin{animation:dshq-rot .8s linear infinite}',
      '@keyframes dshq-rot{to{transform:rotate(360deg)}}',
    ].join('\n');

    const EN = {
      singleChoice: 'Single choice',
      multiChoice: 'Multiple choice',
      selectedCount: 'Selected',
      check: 'Check answer',
      checking: 'Checking…',
      reset: 'Start over',
      correct: 'Correct',
      incorrect: 'Not quite right',
      score: 'Score',
      next: 'Next',
      prev: 'Previous',
      viewResults: 'See results',
      summaryBtn: 'Results',
      review: 'Review questions',
      perfect: 'Perfect score! Every question nailed.',
      goodTry: 'Click any question below to revisit its explanation.',
      unanswered: 'Skipped',
      transport: 'Could not confirm the result. Reconnect and try again.',
      unavailable: 'This action is unavailable right now.',
    };
    const ZH = {
      singleChoice: '单选',
      multiChoice: '多选',
      selectedCount: '已选',
      check: '查看答案',
      checking: '判分中…',
      reset: '重新作答',
      correct: '回答正确',
      incorrect: '回答有误',
      score: '得分',
      next: '下一题',
      prev: '上一题',
      viewResults: '查看成绩',
      summaryBtn: '成绩单',
      review: '逐题回顾',
      perfect: '满分通关！所有题目全部答对。',
      goodTry: '点击下方任意题目即可跳回查看详细选项解析。',
      unanswered: '未作答',
      transport: '暂时无法确认结果，请重新连接后再试。',
      unavailable: '该操作暂时不可用。',
    };

    // Crisp inline SVG icons (zero external icon font dependency)
    function IconCheck(size) {
      return h('svg', { width: size || 16, height: size || 16, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M5 10.5L8.5 14L15 6.5', stroke: 'currentColor', strokeWidth: '2.2', strokeLinecap: 'round', strokeLinejoin: 'round' }),
      );
    }
    function IconCheckCircle() {
      return h('svg', { className: 'dshq-icon-ok', width: 18, height: 18, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': 'true' },
        h('circle', { cx: '10', cy: '10', r: '8.25', stroke: 'currentColor', strokeWidth: '1.75' }),
        h('path', { d: 'M6.5 10.3L8.9 12.7L13.6 7.6', stroke: 'currentColor', strokeWidth: '1.9', strokeLinecap: 'round', strokeLinejoin: 'round' }),
      );
    }
    function IconCrossCircle() {
      return h('svg', { className: 'dshq-icon-err', width: 18, height: 18, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': 'true' },
        h('circle', { cx: '10', cy: '10', r: '8.25', stroke: 'currentColor', strokeWidth: '1.75' }),
        h('path', { d: 'M7.3 7.3L12.7 12.7M12.7 7.3L7.3 12.7', stroke: 'currentColor', strokeWidth: '1.85', strokeLinecap: 'round' }),
      );
    }
    function IconSpinner() {
      return h('svg', { className: 'dshq-spin', width: 14, height: 14, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': 'true' },
        h('circle', { cx: '10', cy: '10', r: '7.5', stroke: 'currentColor', strokeOpacity: '0.28', strokeWidth: '2.2' }),
        h('path', { d: 'M17.5 10a7.5 7.5 0 0 0-7.5-7.5', stroke: 'currentColor', strokeWidth: '2.2', strokeLinecap: 'round' }),
      );
    }
    function IconArrowLeft() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M12.2 5.2L7.4 10L12.2 14.8', stroke: 'currentColor', strokeWidth: '1.9', strokeLinecap: 'round', strokeLinejoin: 'round' }),
      );
    }
    function IconArrowRight() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M7.8 5.2L12.6 10L7.8 14.8', stroke: 'currentColor', strokeWidth: '1.9', strokeLinecap: 'round', strokeLinejoin: 'round' }),
      );
    }
    function IconRefresh() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': 'true' },
        h('path', { d: 'M4.2 10a5.8 5.8 0 0 1 9.9-4.1L16 7.7M16 4.2v3.5h-3.5M15.8 10a5.8 5.8 0 0 1-9.9 4.1L4 12.3M4 15.8v-3.5h3.5', stroke: 'currentColor', strokeWidth: '1.7', strokeLinecap: 'round', strokeLinejoin: 'round' }),
      );
    }
    function ScoreRing(score, total) {
      const pct = total > 0 ? Math.round((score / total) * 100) : 0;
      const r = 22;
      const c = 2 * Math.PI * r;
      const offset = c - (pct / 100) * c;
      const strokeColor = score === total ? 'var(--q-ok)' : 'var(--q-brand)';
      return h('div', { className: 'dshq-ring-wrap', 'aria-hidden': 'true' },
        h('svg', { width: 54, height: 54, viewBox: '0 0 54 54' },
          h('circle', { cx: '27', cy: '27', r: String(r), fill: 'none', stroke: 'var(--q-bg2)', strokeWidth: '4.5' }),
          h('circle', {
            cx: '27', cy: '27', r: String(r), fill: 'none',
            stroke: strokeColor, strokeWidth: '4.5', strokeLinecap: 'round',
            strokeDasharray: String(c), strokeDashoffset: String(offset),
            transform: 'rotate(-90 27 27)',
          }),
        ),
        h('span', { className: 'dshq-ring-pct' }, pct + '%'),
      );
    }

    function key(g, q) { return g + ':' + q; }

    function letter(index) {
      let n = index;
      let out = '';
      do {
        out = String.fromCharCode(65 + (n % 26)) + out;
        n = Math.floor(n / 26) - 1;
      } while (n >= 0);
      return out;
    }

    function hashString(str) {
      let hVal = 2166136261; // FNV-1a
      for (let i = 0; i < str.length; i++) {
        hVal ^= str.charCodeAt(i);
        hVal = Math.imul(hVal, 16777619);
      }
      return hVal >>> 0;
    }

    // Deterministic Fisher–Yates shuffle with non-zero xorshift32 seed guard.
    function shuffledIndices(count, seedKey) {
      const order = [];
      for (let i = 0; i < count; i++) order.push(i);
      let seed = (hashString(seedKey) >>> 0) || 1;
      const next = () => {
        seed ^= seed << 13; seed >>>= 0;
        seed ^= seed >>> 17;
        seed ^= seed << 5; seed >>>= 0;
        return seed / 4294967296;
      };
      for (let i = count - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
      }
      return order;
    }

    function tryParseJson(v) {
      if (typeof v !== 'string') return v;
      const s = v.trim();
      if ((s.startsWith('[') && s.endsWith(']')) || (s.startsWith('{') && s.endsWith('}'))) {
        try { return JSON.parse(s); } catch { return v; }
      }
      return v;
    }

    function coerceList(v) {
      const p = tryParseJson(v);
      if (Array.isArray(p)) return p;
      if (p && typeof p === 'object') return [p];
      return [];
    }

    function normalizeOpt(o) {
      const p = tryParseJson(o);
      if (!p || typeof p !== 'object') return { text: '', explanation: '' };
      return {
        text: typeof p.text === 'string' ? p.text : (typeof p.label === 'string' ? p.label : ''),
        explanation: typeof p.explanation === 'string' ? p.explanation : '',
      };
    }

    function parseGroups(rawDetails) {
      const details = tryParseJson(rawDetails);
      if (!details || typeof details !== 'object') return null;
      const rawGroups = coerceList(details.groups);
      if (rawGroups.length === 0) return null;
      return rawGroups.map((rg, gi) => {
        const g = tryParseJson(rg) || {};
        const qs = coerceList(g.questions).map((rq) => {
          const q = tryParseJson(rq) || {};
          const answer = coerceList(q.answer ?? q.answers).map(normalizeOpt);
          const incorrectOptions = coerceList(
            q.incorrectOptions ?? q.incorrect_options ?? q.distractors ?? q.wrong_options,
          ).map(normalizeOpt);
          return {
            prompt: typeof q.prompt === 'string' ? q.prompt : (typeof q.question === 'string' ? q.question : ''),
            answer,
            incorrectOptions,
          };
        });
        return {
          title: typeof g.title === 'string' && g.title.trim() ? g.title : ('Round ' + (gi + 1)),
          questions: qs,
        };
      });
    }

    function QuizCardBody(props) {
      const { proposal, decision, summary, act, t } = props;
      const groups = useMemo(() => parseGroups(proposal.details), [proposal.details]);
      const results = useMemo(() => {
        if (!decision || decision.phase === 'reset') return [];
        const data = decision.data;
        return data && Array.isArray(data.results) ? data.results : [];
      }, [decision]);

      const flat = useMemo(() => {
        const list = [];
        if (groups) {
          groups.forEach((group, gi) => {
            (Array.isArray(group.questions) ? group.questions : []).forEach((question, qi) => {
              list.push({ gi, qi, groupTitle: group.title, question });
            });
          });
        }
        return list;
      }, [groups]);

      const resultByKey = useMemo(() => {
        const map = {};
        for (const r of results) map[key(r.group, r.question)] = r;
        return map;
      }, [results]);

      const score = decision && decision.phase !== 'reset' && decision.data ? decision.data.score : undefined;
      const totalQ = flat.length;
      const answeredCount = Object.keys(resultByKey).length;
      const decisionPhase = decision ? decision.phase : undefined;

      const [current, setCurrent] = useState(() => {
        const first = flat.findIndex((f) => resultByKey[key(f.gi, f.qi)] === undefined);
        return first === -1 ? Math.max(0, flat.length - 1) : first;
      });
      const [showSummary, setShowSummary] = useState(() =>
        flat.length > 0 && flat.every((f) => resultByKey[key(f.gi, f.qi)] !== undefined),
      );
      const [draft, setDraft] = useState({});
      const [pending, setPending] = useState({});
      const [error, setError] = useState(null);

      // Keep UI in sync if decision arrives asynchronously on reload or resets from another tab
      const prevPhaseRef = useRef(decisionPhase);
      const prevAnsweredRef = useRef(answeredCount);
      useEffect(() => {
        if (decisionPhase === 'reset' && prevPhaseRef.current !== 'reset') {
          setDraft({});
          setCurrent(0);
          setShowSummary(false);
        } else if (prevAnsweredRef.current === 0 && answeredCount === totalQ && totalQ > 0) {
          setShowSummary(true);
        }
        prevPhaseRef.current = decisionPhase;
        prevAnsweredRef.current = answeredCount;
      }, [decisionPhase, answeredCount, totalQ]);

      if (!groups || totalQ === 0) return h('div', { className: 'dshq-root' }, summary);

      const safeIdx = Math.min(current, totalQ - 1);
      const slide = flat[safeIdx];
      const slideKey = key(slide.gi, slide.qi);
      const answered = resultByKey[slideKey];
      const answerCount = slide.question.answer.length;
      const isMultiple = answerCount !== 1;
      const sel = answered ? answered.selected : (draft[slideKey] || []);
      const isLast = safeIdx >= totalQ - 1;
      const submitting = !!pending[slideKey];
      const merged = [...slide.question.answer, ...slide.question.incorrectOptions];
      const order = shuffledIndices(
        merged.length,
        (proposal.callId || '') + '|' + slide.gi + '|' + slide.qi + '|' + slide.question.prompt,
      );

      const toggleOption = (idx) => {
        if (answered || submitting) return;
        setDraft((prev) => {
          const cur = prev[slideKey] || [];
          if (isMultiple) {
            return { ...prev, [slideKey]: cur.includes(idx) ? cur.filter((i) => i !== idx) : [...cur, idx] };
          }
          return { ...prev, [slideKey]: [idx] };
        });
      };

      const submitCurrent = async () => {
        const chosen = draft[slideKey] || [];
        if ((answerCount > 0 && chosen.length === 0) || submitting) return;
        setPending((prev) => ({ ...prev, [slideKey]: true }));
        setError(null);
        try {
          const full = results
            .filter((r) => !(r.group === slide.gi && r.question === slide.qi))
            .map((r) => ({ group: r.group, question: r.question, selected: r.selected }));
          full.push({ group: slide.gi, question: slide.qi, selected: chosen });
          const finished = full.length >= totalQ;
          const result = await act('submit', { answers: full, finished });
          if (result === undefined) setError('transport');
          else if (result.status === 'refused' || result.status === 'unconfirmed') setError('unavailable');
          else setDraft((prev) => { const next = { ...prev }; delete next[slideKey]; return next; });
        } catch {
          setError('transport');
        } finally {
          setPending((prev) => { const next = { ...prev }; delete next[slideKey]; return next; });
        }
      };

      const resetAll = async () => {
        setPending({});
        setError(null);
        try {
          const result = await act('reset');
          if (result === undefined || result.status === 'refused' || result.status === 'unconfirmed') setError('transport');
          else { setDraft({}); setCurrent(0); setShowSummary(false); }
        } catch {
          setError('transport');
        }
      };

      const renderProgressTrack = () => h('div', { className: 'dshq-track', role: 'tablist' },
        ...flat.map((item, idx) => {
          const r = resultByKey[key(item.gi, item.qi)];
          const state = r ? (r.isCorrect ? 'correct' : 'wrong') : 'idle';
          return h('button', {
            key: idx,
            type: 'button',
            className: 'dshq-seg',
            'data-active': !showSummary && idx === safeIdx ? 'true' : 'false',
            'data-state': state,
            title: '#' + (idx + 1) + ' ' + item.question.prompt,
            'aria-label': '#' + (idx + 1),
            onClick: () => { setShowSummary(false); setCurrent(idx); },
          });
        }),
      );

      const renderOption = (displayPos, origIdx, opt) => {
        const selected = Array.isArray(sel) && sel.includes(origIdx);
        const correct = origIdx < answerCount;
        let verdictAttr = undefined;
        if (answered) {
          if (correct) verdictAttr = 'correct';
          else if (selected) verdictAttr = 'wrong';
          else verdictAttr = 'neutral';
        }

        let rightControl;
        if (answered) {
          if (correct) rightControl = IconCheckCircle();
          else if (selected) rightControl = IconCrossCircle();
          else rightControl = null;
        } else if (isMultiple) {
          rightControl = h('span', { className: 'dshq-check' }, selected ? IconCheck(12) : null);
        } else {
          rightControl = h('span', { className: 'dshq-radio' }, selected ? h('span', { className: 'dshq-radio-dot' }) : null);
        }

        return h('div', {
          key: origIdx,
          className: 'dshq-card',
          'data-tone': String(displayPos % 4),
          'data-interactive': answered ? 'false' : 'true',
          'data-selected': !answered && selected ? 'true' : 'false',
          'data-verdict': verdictAttr,
        },
          h('button', {
            className: 'dshq-opt-btn',
            type: 'button',
            disabled: !!answered || submitting,
            onClick: () => toggleOption(origIdx),
            'aria-pressed': selected,
          },
            h('span', { className: 'dshq-keycap' }, letter(displayPos)),
            h('span', { className: 'dshq-opt-label' }, opt.text),
            rightControl && h('span', { className: 'dshq-indicator' }, rightControl),
          ),
          answered && opt.explanation && h('div', { className: 'dshq-exp' }, opt.explanation),
        );
      };

      const renderSummaryView = () => {
        const finalScore = score ?? 0;
        return h('div', { className: 'dshq-root' },
          h('style', null, CSS),
          summary,
          h('div', { className: 'dshq-header' }, renderProgressTrack()),
          h('div', { className: 'dshq-summary-hero' },
            h('div', { className: 'dshq-hero-main' },
              ScoreRing(finalScore, totalQ),
              h('div', { className: 'dshq-hero-text' },
                h('div', { className: 'dshq-summary-score' }, t('score') + '  ' + finalScore + ' / ' + totalQ),
                h('div', { className: 'dshq-summary-note' }, finalScore === totalQ ? t('perfect') : t('goodTry')),
              ),
            ),
            h('div', { className: 'dshq-footer-right' },
              h('button', {
                className: 'dshq-btn dshq-btn-ghost', type: 'button',
                onClick: () => { setShowSummary(false); setCurrent(0); },
              }, t('review')),
              h('button', {
                className: 'dshq-btn dshq-btn-primary', type: 'button',
                onClick: () => { resetAll(); },
              }, IconRefresh(), t('reset')),
            ),
          ),
          h('div', { className: 'dshq-breakdown' },
            ...flat.map((item, idx) => {
              const r = resultByKey[key(item.gi, item.qi)];
              return h('button', {
                key: idx,
                type: 'button',
                className: 'dshq-row-btn',
                onClick: () => { setCurrent(idx); setShowSummary(false); },
              },
                h('span', { className: 'dshq-row-title' },
                  h('span', { className: 'dshq-row-num' }, '#' + (idx + 1)),
                  item.question.prompt,
                ),
                r
                  ? (r.isCorrect ? IconCheckCircle() : IconCrossCircle())
                  : h('span', { className: 'dshq-pill' }, t('unanswered')),
              );
            }),
          ),
        );
      };

      if (showSummary) return renderSummaryView();

      const canCheck = !submitting && (answerCount === 0 || (Array.isArray(sel) && sel.length > 0));

      return h('div', { className: 'dshq-root' },
        h('style', null, CSS),
        summary,
        h('div', { className: 'dshq-header' },
          h('div', { className: 'dshq-topbar' },
            h('div', { className: 'dshq-badges' },
              slide.groupTitle && h('span', { className: 'dshq-pill dshq-pill-group', title: slide.groupTitle }, slide.groupTitle),
              h('span', { className: 'dshq-pill' }, (safeIdx + 1) + ' / ' + totalQ),
              h('span', { className: 'dshq-pill' + (isMultiple ? ' dshq-pill-multi' : '') }, isMultiple ? t('multiChoice') : t('singleChoice')),
            ),
            h('div', { className: 'dshq-badges' },
              score !== undefined && h('span', { className: 'dshq-pill dshq-pill-score' }, t('score') + ' ' + score + '/' + totalQ),
              answeredCount > 0 && h('button', {
                type: 'button',
                className: 'dshq-pill',
                style: { cursor: 'pointer' },
                onClick: () => setShowSummary(true),
              }, t('summaryBtn')),
            ),
          ),
          renderProgressTrack(),
        ),
        error && h('div', { className: 'dshq-error', role: 'alert' }, t(error)),
        h('div', { className: 'dshq-stage' },
          h('div', { className: 'dshq-prompt' },
            h('span', { className: 'dshq-qnum' }, (slide.qi + 1) + '.'),
            slide.question.prompt,
          ),
          h('div', { className: 'dshq-options' },
            ...order.map((origIdx, displayPos) => renderOption(displayPos, origIdx, merged[origIdx])),
          ),
          h('div', { className: 'dshq-footer' },
            h('div', { className: 'dshq-footer-left' },
              answered
                ? h('span', { className: 'dshq-verdict', 'data-correct': answered.isCorrect ? 'true' : 'false' },
                    answered.isCorrect ? IconCheckCircle() : IconCrossCircle(),
                    answered.isCorrect ? t('correct') : t('incorrect'),
                  )
                : (isMultiple && sel.length > 0
                    ? h('span', { className: 'dshq-sel-hint' }, t('selectedCount') + ' ' + sel.length)
                    : null),
            ),
            h('div', { className: 'dshq-footer-right' },
              safeIdx > 0 && h('button', {
                className: 'dshq-btn dshq-btn-ghost', type: 'button',
                onClick: () => setCurrent(safeIdx - 1),
              }, IconArrowLeft(), t('prev')),
              !answered
                ? h('button', {
                    className: 'dshq-btn dshq-btn-primary', type: 'button',
                    disabled: !canCheck,
                    onClick: () => { submitCurrent(); },
                  }, submitting ? IconSpinner() : null, submitting ? t('checking') : t('check'))
                : h('button', {
                    className: 'dshq-btn dshq-btn-primary', type: 'button',
                    onClick: () => { isLast ? setShowSummary(true) : setCurrent(safeIdx + 1); },
                  }, isLast ? t('viewResults') : t('next'), !isLast ? IconArrowRight() : null),
            ),
          ),
        ),
      );
    }

    return {
      inject: ['locale', 'actionCards'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register('quiz', { en: EN, zh: ZH }), 'learning-quiz: locale');
        ctx.effect(() => ctx.actionCards.register({
          action: 'start_quiz', locale: 'quiz', Body: QuizCardBody,
        }), 'learning-quiz: card body');
      },
    };
  },
});
