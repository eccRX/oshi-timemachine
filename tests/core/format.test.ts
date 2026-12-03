import { describe, expect, it } from 'vitest'
import { binner, esc, fmtK, niceStep, sanitizeTip, tipA } from '../../src/core/format'

describe('esc / tipA (tooltip html safety)', () => {
  it('escapes markup in user-provided text', () => {
    expect(esc('<img src=x onerror="a">')).toBe('&lt;img src=x onerror=&quot;a&quot;&gt;')
    expect(esc("a&b'")).toBe('a&amp;b&#39;')
    expect(esc(null)).toBe('')
  })
  it('builds a data-tip attribute from already-escaped html', () => {
    expect(tipA(`<b>${esc('<script>')}</b>`)).toEqual({ 'data-tip': '<b>&lt;script&gt;</b>' })
  })
})

describe('sanitizeTip (tooltip boundary)', () => {
  it('keeps the small set of markup the charts emit', () => {
    const ok = '<b>2024/01</b><br><span class="sw" style="background:var(--s1)"></span>A：1<small>x</small>'
    expect(sanitizeTip(ok)).toBe(ok)
  })
  it('neutralizes any other markup even if a caller forgot esc()', () => {
    expect(sanitizeTip('<img src=x onerror="alert(1)">')).toBe('&lt;img src=x onerror="alert(1)"&gt;')
    expect(sanitizeTip('<b onclick="x">a</b>')).toBe('&lt;b onclick="x"&gt;a</b>')
    expect(sanitizeTip('<span style="background:url(x)">')).toBe('&lt;span style="background:url(x)"&gt;')
    expect(sanitizeTip('a < b > c')).toBe('a &lt; b &gt; c')
    expect(sanitizeTip('<scr<script>ipt>')).toBe('&lt;scr&lt;script&gt;ipt&gt;')
  })
})

describe('axis helpers', () => {
  it('picks 1/2/5 steps', () => {
    expect(niceStep(0.7)).toBe(1)
    expect(niceStep(37)).toBe(50)
    expect(niceStep(180)).toBe(200)
  })
  it('abbreviates thousands', () => {
    expect(fmtK(1500)).toBe('1.5k')
    expect(fmtK(2000)).toBe('2k')
    expect(fmtK(12)).toBe('12')
  })
  it('bins zero as 0 and positives into 1..5', () => {
    const b = binner([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(b(0)).toBe(0)
    expect(b(1)).toBe(1)
    expect(b(10)).toBe(5)
  })
})
