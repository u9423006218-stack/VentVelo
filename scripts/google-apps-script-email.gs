/**
 * VentVelo Gmail Auto-Mailer (Google Apps Script Web App)
 *
 * Setup (2 min, free, 99.99% Google uptime, works on GitHub Pages):
 * 1. Log in to Google as ventspilsvelo@gmail.com and open https://script.google.com
 * 2. Create a new project, paste this entire file, and save.
 * 3. Click Deploy -> New deployment -> Type: Web app
 *    - Execute as: Me (ventspilsvelo@gmail.com)
 *    - Who has access: Anyone
 * 4. Authorize Gmail permissions once and copy the Web App URL (https://script.google.com/macros/s/.../exec).
 * 5. Add it as repository Variable/Secret VITE_EMAIL_WEBHOOK_URL in GitHub -> Settings -> Secrets and variables -> Actions.
 */

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents || '{}');
    var storeEmail = data.storeEmail || 'ventspilsvelo@gmail.com';
    var customerEmail = (data.customerEmail || '').trim();
    var subject = data.subject || 'VentVelo pieteikums';
    var htmlBody = data.htmlBody || '';
    var textBody = data.textBody || 'VentVelo pieteikums';

    var options = {
      htmlBody: htmlBody,
      name: 'VentVelo Darbnīca & Salons',
      replyTo: customerEmail || storeEmail,
    };

    if (data.pdfBase64 && data.pdfFilename) {
      var pdfBytes = Utilities.base64Decode(data.pdfBase64);
      options.attachments = [
        Utilities.newBlob(pdfBytes, 'application/pdf', data.pdfFilename),
      ];
    }

    // 1. Send to store owner (ventspilsvelo@gmail.com)
    GmailApp.sendEmail(storeEmail, subject, textBody, options);

    // 2. Send separate confirmation copy to the customer
    if (customerEmail && customerEmail.toLowerCase() !== storeEmail.toLowerCase()) {
      var customerOptions = {
        htmlBody: htmlBody,
        name: 'VentVelo Darbnīca & Salons',
        replyTo: storeEmail,
      };
      if (options.attachments) {
        customerOptions.attachments = options.attachments;
      }
      GmailApp.sendEmail(customerEmail, subject, textBody, customerOptions);
    }

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
