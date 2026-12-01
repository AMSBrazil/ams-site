/**
 * AMS — recebimento do formulário de contato do site (substitui o Formspree).
 *
 * Como instalar (uma vez):
 *  1. Crie uma planilha nova no Google Drive, por exemplo "AMS - Contatos do site".
 *  2. Na planilha: Extensões > Apps Script. Apague o código de exemplo e cole este arquivo inteiro.
 *  3. Ajuste DESTINO (e, se quiser, CHAVE) logo abaixo e salve.
 *  4. Implantar > Nova implantação > tipo "App da Web":
 *       Executar como: Eu   |   Quem pode acessar: Qualquer pessoa
 *     Autorize quando o Google pedir. Copie a URL que termina em /exec.
 *  5. Essa URL vira o secret CONTACT_ENDPOINT do Worker "ams-forms" na Cloudflare
 *     (e a CHAVE, se usada, vira o secret CONTACT_KEY).
 *
 * Cada mensagem: vira uma linha na aba "Contatos" e um e-mail para DESTINO
 * (com "Responder" indo direto para quem escreveu).
 */

const DESTINO = 'contact@amsbrazil.com';   // para onde vão os e-mails (pode ser mais de um, separados por vírgula)
const CHAVE = '';                          // opcional: mesma senha do secret CONTACT_KEY do Worker
const ABA = 'Contatos';

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (CHAVE && d._key !== CHAVE) return resposta_(false, 'chave inválida');

    const nome = limpa_(d.name, 120);
    const email = limpa_(d.email, 200);
    const assunto = limpa_(d.subject, 200);
    const mensagem = limpa_(d.message, 5000);
    const titulo = limpa_(d._subject, 200) || 'Novo contato via site AMS';
    if (!nome || !email || !mensagem) return resposta_(false, 'campos obrigatórios');

    // 1) guarda na planilha
    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    const aba = planilha.getSheetByName(ABA) || planilha.insertSheet(ABA);
    if (aba.getLastRow() === 0) {
      aba.appendRow(['Data', 'Nome', 'E-mail', 'Assunto', 'Mensagem']);
      aba.setFrozenRows(1);
    }
    aba.appendRow([new Date(), nome, email, assunto, mensagem]);

    // 2) avisa por e-mail
    const corpo =
      'Nova mensagem pelo site www.amsbrazil.com\n\n' +
      'Nome: ' + nome + '\n' +
      'E-mail: ' + email + '\n' +
      'Assunto: ' + (assunto || '-') + '\n\n' +
      mensagem + '\n\n' +
      '— Todas as mensagens ficam na planilha: ' + planilha.getUrl();
    MailApp.sendEmail({
      to: DESTINO,
      replyTo: email,
      subject: titulo + (assunto ? ' — ' + assunto : ''),
      body: corpo,
      name: 'Site AMS'
    });
    return resposta_(true);
  } catch (err) {
    console.error(err);
    return resposta_(false, String(err));
  }
}

function limpa_(v, max) {
  return String(v == null ? '' : v).replace(/\u0000/g, '').trim().slice(0, max);
}

function resposta_(ok, erro) {
  return ContentService.createTextOutput(JSON.stringify(ok ? { ok: true } : { ok: false, error: erro }))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Teste manual: no editor, escolha "testeEnvio" e clique em Executar. Deve chegar um e-mail e surgir uma linha. */
function testeEnvio() {
  const r = doPost({ postData: { contents: JSON.stringify({
    name: 'Teste', email: DESTINO.split(',')[0], subject: 'teste', message: 'Mensagem de teste do Apps Script.', _key: CHAVE
  }) } });
  console.log(r.getContent());
}
