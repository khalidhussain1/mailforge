export interface StarterTemplate {
  category: string;
  name: string;
  subject: string;
  htmlBody: string;
}

/** The business's real contact channels: edit here and every starter template follows. */
const SOCIAL = {
  snapchat: "https://snapchat.com/t/evrN5Elx",
  snapchatLabel: "snapchat.com/t/evrN5Elx",
  telegram: "https://t.me/stella051811",
  telegramLabel: "@stella051811",
  whatsapp: "https://wa.me/18564933082",
  whatsappLabel: "+1 (856) 493-3082",
};

const SOCIAL_FOOTER = `
<p style="margin-top:24px;font-size:13px;color:#6b7280">
  Stay connected:
  <a href="${SOCIAL.telegram}" style="color:#229ed9;text-decoration:none">Telegram</a> ·
  <a href="${SOCIAL.snapchat}" style="color:#d4a800;text-decoration:none">Snapchat</a> ·
  <a href="${SOCIAL.whatsapp}" style="color:#25d366;text-decoration:none">WhatsApp</a>
</p>`;

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    // Written to stay in the Primary inbox: reads like a personal note, no images,
    // no buttons, no sales words, plain-text links, and it invites a reply.
    category: "Welcome",
    name: "Simple hello (inbox-friendly)",
    subject: "Hi {{firstName}}, quick hello",
    htmlBody: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#222">
<p>Hi {{firstName}},</p>
<p>Just a quick hello from us. We hope you're doing well.</p>
<p>If you'd like to stay in touch or have any questions, you can reach us here:</p>
<p>
  Telegram: <a href="${SOCIAL.telegram}" style="color:#229ed9">${SOCIAL.telegramLabel}</a><br>
  Snapchat: <a href="${SOCIAL.snapchat}" style="color:#d4a800">${SOCIAL.snapchatLabel}</a><br>
  WhatsApp: <a href="${SOCIAL.whatsapp}" style="color:#25d366">${SOCIAL.whatsappLabel}</a>
</p>
<p>Or simply reply to this email. We read every message.</p>
<p>Best regards,<br>Stella</p>
</div>`,
  },
  {
    category: "Social & Follow Us",
    name: "Follow us on social media",
    subject: "{{firstName}}, let's stay connected!",
    htmlBody: `<p>Hi {{firstName}},</p>
<p>We'd love to keep you posted on new products, offers, and updates — the fastest way is to follow us where we post daily:</p>
<p style="text-align:center;margin:24px 0">
  <a href="${SOCIAL.telegram}" style="display:inline-block;margin:4px;padding:10px 18px;background:#229ed9;color:#fff;border-radius:6px;text-decoration:none">Join on Telegram</a>
  <a href="${SOCIAL.snapchat}" style="display:inline-block;margin:4px;padding:10px 18px;background:#fffc00;color:#111;border-radius:6px;text-decoration:none">Add on Snapchat</a>
  <a href="${SOCIAL.whatsapp}" style="display:inline-block;margin:4px;padding:10px 18px;background:#25d366;color:#fff;border-radius:6px;text-decoration:none">Chat on WhatsApp</a>
</p>
<p>See you there!</p>`,
  },
  {
    category: "Promotional",
    name: "Sale / limited-time offer",
    subject: "{{firstName}}, a special offer just for you",
    htmlBody: `<p>Hi {{firstName}},</p>
<p>For a limited time, we're giving our customers an exclusive deal. Don't miss out!</p>
<p style="text-align:center;margin:24px 0">
  <a href="#" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;border-radius:6px;text-decoration:none;font-weight:600">Shop the offer</a>
</p>
<p>Thanks for being one of our valued customers.</p>
${SOCIAL_FOOTER}`,
  },
  {
    category: "Welcome",
    name: "Welcome / thank you",
    subject: "Welcome, {{firstName}} — glad to have you",
    htmlBody: `<p>Hi {{firstName}},</p>
<p>Thank you for being a customer — we really appreciate it. We'll use this list to occasionally share updates, offers, and news, and you can unsubscribe any time from the link in every email.</p>
<p>In the meantime, here's where else you can find us:</p>
${SOCIAL_FOOTER}`,
  },
  {
    category: "Newsletter",
    name: "Simple update / announcement",
    subject: "{{firstName}}, here's what's new",
    htmlBody: `<p>Hi {{firstName}},</p>
<p>Quick update on what's new with us this month:</p>
<ul>
  <li>Update one — replace with your real news</li>
  <li>Update two — replace with your real news</li>
</ul>
<p>Thanks for reading!</p>
${SOCIAL_FOOTER}`,
  },
  {
    category: "Re-engagement",
    name: "We miss you",
    subject: "{{firstName}}, it's been a while",
    htmlBody: `<p>Hi {{firstName}},</p>
<p>We noticed it's been a while since we last connected. We'd love to have you back — here's what you've missed, and a reason to check back in.</p>
<p style="text-align:center;margin:24px 0">
  <a href="#" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;border-radius:6px;text-decoration:none;font-weight:600">See what's new</a>
</p>
${SOCIAL_FOOTER}`,
  },
];
