<script lang="ts">
  import type { PieceId } from '../game/pieces'
  let { piece, size = 60 }: { piece: PieceId; size?: number } = $props()
  const col = $derived(piece & 1 ? '#2cb67d' : '#e53170')
  const light = $derived(piece & 1 ? '#5dd9a0' : '#ff6b9d')
  const dark = $derived(piece & 1 ? '#1a8a5a' : '#a01050')
  const isTall = $derived(!(piece & 2))
  const isCircle = $derived(!(piece & 4))
  const isHollow = $derived(!(piece & 8))
  const h = $derived(size * (isTall ? 0.85 : 0.5))
  const w = $derived(size * 0.6)
  const cx = $derived(size / 2)
  const top = $derived(cx + (isTall ? -2 : 4) - h / 2)
  const r = $derived(w / 2)
  const bw = $derived(w)
  const bx = $derived(cx - r)
  const hx = $derived(cx)
  const hy = $derived(top + 3)
</script>

<svg viewBox="0 0 {size} {size}" width={size} height={size} aria-hidden="true">

  <ellipse cx={cx} cy={size*0.88} rx={w*0.45} ry={3} fill="rgba(0,0,0,0.3)"/>
  {#if isCircle}
    <rect x={cx-r} y={top+r*0.3} width={r*2} height={h-r*0.6} fill={col} rx="2"/>
    <ellipse cx={cx} cy={top+r*0.3} rx={r} ry={r*0.35} fill={light}/>
    <ellipse cx={cx} cy={top+h-r*0.3} rx={r} ry={r*0.35} fill={dark}/>
    <rect x={cx-r+3} y={top+r*0.5} width={3} height={h-r*1.2} fill={light} opacity="0.4" rx="1"/>
    {#if isHollow}
      <ellipse cx={cx} cy={top+r*0.3} rx={r*0.5} ry={r*0.2} fill="#0f0e17"/>
      <ellipse cx={cx} cy={top+r*0.3+1} rx={r*0.4} ry={r*0.15} fill="#1a1a2e"/>
    {/if}
  {:else}
    <rect x={bx} y={top+6} width={bw} height={h-6} fill={col}/>
    <polygon points="{bx},{top+6} {bx+6},{top} {bx+bw+6},{top} {bx+bw},{top+6}" fill={light}/>
    <polygon points="{bx+bw},{top+6} {bx+bw+6},{top} {bx+bw+6},{top+h-6} {bx+bw},{top+h}" fill={dark}/>
    <rect x={bx+3} y={top+10} width={3} height={Math.max(0, h - 20)} fill={light} opacity="0.3"/>
    {#if isHollow}
      <polygon points="{hx-bw*0.25},{hy+3} {hx-bw*0.25+4},{hy} {hx+bw*0.25+4},{hy} {hx+bw*0.25},{hy+3}" fill="#0f0e17"/>
      <rect x={hx-bw*0.2} y={hy+3} width={bw*0.4} height={4} fill="#1a1a2e"/>
    {/if}
  {/if}

</svg>