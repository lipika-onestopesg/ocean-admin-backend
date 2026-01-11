const sgMail = require('@sendgrid/mail');
const prisma = require('./prismaClient');

if (!process.env.SENDGRID_API_KEY) {
  console.warn('SENDGRID_API_KEY is not set. Emails will fail to send.');
} else {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

function ensureArray(v) {
  return !v ? undefined : (Array.isArray(v) ? v : [v]);
}

/**
 * options: { from, to, subject, text, html, template?, templateVars?, attachments?, inline? }
 */
async function sendEmail(options = {}) {
  const {
    from = "Maketplace | Onestop ESG <marketplace@onestopesg.com>",
    to,
    cc,
    subject,
    text,
    html,
    template,
    templateVars,
    attachments,
    inline,
    asm
  } = options;

  const toAddresses = ensureArray(to);

  if (!toAddresses || toAddresses.length === 0) {
    return { success: false, error: 'Missing "to" address' };
  }

  const msg = {
    to: toAddresses,
    from, 
    subject,
    text,
    html,
    cc,
    asm
  };

  if (template) {
    msg.templateId = template;
    if (templateVars) {
      msg.dynamicTemplateData = templateVars;
    }
  }

  msg.attachments = [];

  // Handle regular attachments
  if (attachments && Array.isArray(attachments)) {
    attachments.forEach(att => {
        msg.attachments.push({
            content: att.data.toString('base64'),
            filename: att.filename,
            type: att.contentType,
            disposition: 'attachment'
        });
    });
  }

  // Handle Inline Attachments (Images)
  if (inline && Array.isArray(inline)) {
    inline.forEach(item => {
      msg.attachments.push({
        content: item.data.toString('base64'),
        filename: item.filename,
        type: item.contentType,
        disposition: 'inline',
        content_id: item.filename
      });
    });
  }
  if (msg.attachments.length === 0) {
    delete msg.attachments;
  }

  try {
    const [response] = await sgMail.send(msg);
    return { success: true, raw: response };
  } catch (err) {
    console.error('SendGrid send error:', err);
    const detailedError = err.response && err.response.body && err.response.body.errors 
      ? err.response.body.errors 
      : err.message;
      
    return { success: false, error: detailedError, raw: err };
  }
}

async function sendEmailAndLog(options, logDetails = {}, id) {
  const result = await sendEmail(options);

  const {
    userId,
    emailType,
    imageBucketUrl = "",
    base64SizeBytes,
    originalFileName,
    contentType
  } = logDetails;

  const status = result.success ? 'SENT' : 'FAILED';
  const error = result.error ? JSON.stringify(result.error) : null;
  
  const emailMessageId = result.raw && result.raw.headers ? result.raw.headers['x-message-id'] : null;
  const emailResponse = result.raw ? JSON.stringify({ statusCode: result.raw.statusCode, headers: result.raw.headers }) : null;

  const toEmail = Array.isArray(options.to) ? options.to.join(',') : (options.to || '');
  const templateId = options.template || 'NO_TEMPLATE';
  const placeholderData = options.templateVars ? JSON.stringify(options.templateVars) : '{}';

  if (userId) {
    try {
      if(id){
        await prisma.emailLog.update({
          where: {id}, 
          data: {
            userId,
            email: toEmail,
            templateId,
            placeholderData,
            emailType,
            imageBucketUrl,
            base64SizeBytes,
            originalFileName,
            contentType,
            emailMessageId,
            emailResponse,
            status,
            error
          }
        });
      }else{
        await prisma.emailLog.create({
          data: {
            userId,
            email: toEmail,
            templateId,
            placeholderData,
            emailType,
            imageBucketUrl,
            base64SizeBytes,
            originalFileName,
            contentType,
            emailMessageId,
            emailResponse,
            status,
            error
          }
        });
      }
        
    } catch (logErr) {
      console.error('Failed to create EmailLog:', logErr);
    }
  } else {
    console.warn('sendEmailAndLog: Missing userId, skipping log.');
  }

  return result;
}

module.exports = { sendEmail, sendEmailAndLog };