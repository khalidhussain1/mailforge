export interface StarterTemplate {
  category: string;
  name: string;
  subject: string;
  htmlBody: string;
}

const SOCIAL_FOOTER = `
<p style="margin-top:24px;font-size:13px;color:#6b7280">
  Stay connected:
  <a href="https://facebook.com/yourpage" style="color:#1877f2;text-decoration:none">Facebook</a> ·
  <a href="https://instagram.com/yourpage" style="color:#e4405f;text-decoration:none">Instagram</a> ·
  <a href="https://t.me/yourchannel" style="color:#229ed9;text-decoration:none">Telegram</a>
</p>
<!-- Replace the three links above with your real page/channel URLs before sending. -->`;

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    category: "Social & Follow Us",
    name: "Follow us on social media",
    subject: "{{firstName}}, let's stay connected!",
    htmlBody: `<p>Hi {{firstName}},</p>
<p>We'd love to keep you posted on new products, offers, and updates — the fastest way is to follow us where we post daily:</p>
<p style="text-align:center;margin:24px 0">
  <a href="https://facebook.com/yourpage" style="display:inline-block;margin:4px;padding:10px 18px;background:#1877f2;color:#fff;border-radius:6px;text-decoration:none">Follow on Facebook</a>
  <a href="https://instagram.com/yourpage" style="display:inline-block;margin:4px;padding:10px 18px;background:#e4405f;color:#fff;border-radius:6px;text-decoration:none">Follow on Instagram</a>
  <a href="https://t.me/yourchannel" style="display:inline-block;margin:4px;padding:10px 18px;background:#229ed9;color:#fff;border-radius:6px;text-decoration:none">Join on Telegram</a>
</p>
<p>See you there!</p>
<!-- Replace the three links above with your real page/channel URLs before sending. -->`,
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
