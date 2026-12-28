import {describe,it,expect} from 'vitest';
import {renderManualHtml} from '../src/webview/manual.js';
describe('manual view',()=>{
 it('escapes markup and preserves safe navigation',()=>{
 const html=renderManualHtml('# Guia\n<script>alert(1)</script>','nonce');
 expect(html).toContain('<h1>Guia</h1>');
 expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
 expect(html).not.toContain('<script>alert(1)</script>');
 expect(html).toContain('Manual no GitHub');
 expect(html).toContain('id="detach"');
 expect(renderManualHtml('Manual','nonce',true)).not.toContain('id="detach"');
 });
});
