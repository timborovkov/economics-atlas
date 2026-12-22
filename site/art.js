/* A drawing for every lesson. ART.add({ id: '<path class="w" .../>' }) in the art-*.js files; ART.svg(id) gives the picture.
   Canvas 240 x 150, the ground is y = 138, nothing behind the subject is filled: pages put the course colour there. */
const ART = (() => {
  const all = {};
  return { all, add: o => Object.assign(all, o), svg: (id, c = '') => all[id] ? `<svg class="art ${c}" viewBox="0 0 240 150" aria-hidden="true" focusable="false">${all[id]}</svg>` : '' };
})();
if (typeof globalThis !== 'undefined') globalThis.ART = ART;
ART.add({
  /* one shop on the hill, one queue, one very large price tag */
  'mi-monopoly': `<path class="d" d="M8 138H232"/><path class="w" d="M66 138V74H150V138Z"/><path class="n" d="M76 138V98H98V138Z"/><path class="b" d="M108 96H142V120H108Z"/><path class="t" d="M125 96V120M108 108H142"/><circle class="g" cx="93" cy="119" r="1.500"/>
<path class="r" d="M58 74L66 50H150L158 74Z"/><path class="w" d="M75 74L80 50H97L95 74ZM115 74L114 50H131L135 74Z"/><path class="r" d="M58 74a9 8 0 0 0 18 0a10 8 0 0 0 20 0a10 8 0 0 0 20 0a10 8 0 0 0 20 0a11 8 0 0 0 22 0Z"/>
<path class="g" d="M88 50L83 24L97 35L108 17L119 35L133 24L128 50Z"/><circle class="r" cx="108" cy="42" r="3.500"/><circle class="w" cx="93" cy="43" r="2"/><circle class="w" cx="123" cy="43" r="2"/>
<g class="sway" style="transform-origin:190px 60px"><path class="o" d="M176 62Q186 50 196 60"/><path class="y" d="M172 64L188 56L212 66V108H172Z"/><circle class="n" cx="188" cy="67" r="3"/><path class="o" d="M198 80Q192 75 187 79T192 88T197 97T185 97M192 73V103"/></g>
<g><circle class="p1" cx="22" cy="104" r="6.500"/><path class="b" d="M13 138V122a9 9 0 0 1 18 0V138Z"/><circle class="p3" cx="42" cy="108" r="6"/><path class="r" d="M34 138V124a8 8 0 0 1 16 0V138Z"/></g>`,
  /* a boat, a net, fewer fish than there were */
  'gr-fish': `<g class="bob"><path class="t" d="M122 24V84"/><path class="r" d="M122 26L152 35L122 44Z"/><path class="w" d="M92 84V60H140V84Z"/><path class="b" d="M100 66H112V76H100ZM120 66H132V76H120Z"/><path class="r" d="M48 82H184L168 106H64Z"/><path class="w" d="M53 89H179L175 95H57Z"/><path class="o" d="M66 82L82 48L92 60"/><path class="o" d="M82 48L30 100"/></g>
<path class="bl" d="M8 103Q22 96 36 103T64 103T92 103T120 103T148 103T176 103T204 103T232 103V138H8Z"/>
<path class="f" d="M30 100V122Q30 134 44 134Q58 134 58 122V104"/><path class="t" d="M37 103V131M44 104V134M51 104V131M30 113H58M31 123H57"/>
<g class="slide"><path class="g" d="M104 120Q114 111 126 120L134 114V127L126 121Q114 130 104 120Z"/><circle class="n" cx="111" cy="119" r="1.300"/></g><path class="w" d="M168 126Q177 118 187 126L194 121V132L187 127Q177 134 168 126Z"/><circle class="n" cx="174" cy="125" r="1.200"/>
<circle class="g" cx="206" cy="32" r="12"/><path class="t" d="M176 58q5-6 10 0q5-6 10 0M20 48q5-6 10 0q5-6 10 0"/>`
});
ART.add({
  /* an owl marking papers */
  'x-exam': `<path class="d" d="M8 138H232"/><path class="w" d="M20 138L34 96H104L96 138Z"/><path class="t" d="M44 108H90M41 118H86M37 128H72"/><path class="r" d="M78 122L83 128L94 113L97 116L83 134L75 125Z"/><path class="s" d="M150 138V132H226V138Z"/><path class="b" d="M156 132V122H222V132Z"/><path class="r" d="M150 122V112H216V122Z"/><path class="t" d="M168 122V132M162 112V122"/>
<g class="bob"><path class="v" d="M96 138Q86 70 100 52L104 36L118 45H140L154 36L158 52Q172 70 162 138Z"/><path class="y" d="M108 138Q100 96 129 90Q158 96 150 138Z"/><path class="t" d="M118 108l5 5 5-5M131 108l5 5 5-5M112 121l5 5 5-5M125 121l5 5 5-5M138 121l5 5 5-5"/><circle class="w" cx="115" cy="64" r="14"/><circle class="w" cx="143" cy="64" r="14"/><circle class="n" cx="117" cy="66" r="5"/><circle class="n" cx="141" cy="66" r="5"/><path class="g" d="M123 74H135L129 86Z"/><path class="n" d="M88 34L129 18L170 34L129 50Z"/><path class="o" d="M162 37V56"/><path class="g" d="M158 56H166L168 68H156Z"/></g>
<g class="sway" style="transform-origin:98px 104px"><path class="v" d="M98 88Q80 96 84 112Q96 118 104 106Z"/><path class="g" d="M66 86L72 82L92 110L84 114Z"/><path class="n" d="M84 114L92 110L93 120Z"/></g>`,
  /* a word book on its stand, letters flying out */
  'x-words': `<path class="d" d="M8 138H232"/><path class="n" d="M112 122H128V138H112Z"/><path class="r" d="M22 60L120 76L218 60V126L120 136L22 126Z"/><path class="w" d="M30 52Q80 44 120 66V126Q80 108 30 116Z"/><path class="w" d="M210 52Q160 44 120 66V126Q160 108 210 116Z"/><path class="t" d="M62 70Q86 68 106 78M62 82Q86 80 106 90M42 94Q80 90 106 102M42 104Q80 100 106 112M134 78Q154 68 176 69M134 90Q154 80 198 81M134 102Q154 92 198 93M134 113Q154 103 180 104"/><path class="b" d="M40 66H54V84H40Z"/><path class="g" d="M182 62H198V74H182Z"/><path class="r" d="M196 112L200 134L206 128L212 132L208 112Z"/>
<g class="bob"><path class="g" d="M66 40L78 8H88L100 40H90L87 32H79L76 40ZM81 24H85L83 17Z" fill-rule="evenodd"/><path class="w" d="M112 32V4H126Q136 6 132 16Q142 20 136 30Q132 34 124 33ZM121 11V15H125Q127 13 125 11ZM121 22V27H127Q130 24 127 22Z" fill-rule="evenodd"/><path class="r" d="M176 14Q160 2 150 18Q146 36 162 40Q172 41 177 33L169 28Q160 34 158 23Q160 12 169 19Z"/></g>`
});
