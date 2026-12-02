import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import { SITE_CONFIG } from "@/lib/site-config";

export interface EnquiryEmailData {
  referenceNumber: string;
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  serviceType: string;
  hireType?: string | null;
  budgetRange?: string | null;
  timeline?: string | null;
  description: string;
  attachmentUrl?: string | null;
}

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface EnquiryEmailsResult {
  success: boolean;
  adminResult: EmailSendResult;
  clientResult: EmailSendResult;
  error?: string;
}

const PLACEHOLDER_VALUES = new Set([
  "your_gmail_address@gmail.com",
  "your-email@gmail.com",
  "your_16_character_app_password",
  "your-gmail-app-password",
  "your_receiving_email@gmail.com",
  "your-receiving-email@gmail.com",
]);

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getSafeDisplayValue(value?: string | null, fallback = "Not specified"): string {
  const trimmed = value?.trim();
  return trimmed ? escapeHtml(trimmed) : fallback;
}

function resolveSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const rawPort = Number(process.env.SMTP_PORT || "587");
  const port = Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 587;
  const secureEnv = process.env.SMTP_SECURE?.trim().toLowerCase();
  const secure = secureEnv ? secureEnv === "true" : port === 465;

  const user =
    process.env.SMTP_USER?.trim() || process.env.GMAIL_USER?.trim() || "";
  const pass = (
    process.env.SMTP_PASS ||
    process.env.GMAIL_APP_PASSWORD ||
    ""
  ).replace(/\s+/g, "");

  const rawFrom = process.env.SMTP_FROM?.trim();
  const from =
    rawFrom && !rawFrom.includes("your-email@gmail.com")
      ? rawFrom
      : `"${SITE_CONFIG.name} Admin" <${user}>`;

  const notificationTo =
    process.env.ENQUIRY_NOTIFICATION_EMAIL?.trim() || user;

  if (
    !user ||
    !pass ||
    PLACEHOLDER_VALUES.has(user.toLowerCase()) ||
    PLACEHOLDER_VALUES.has(pass.toLowerCase())
  ) {
    return null;
  }

  return {
    host,
    port,
    secure,
    user,
    pass,
    from,
    notificationTo:
      notificationTo && !PLACEHOLDER_VALUES.has(notificationTo.toLowerCase())
        ? notificationTo
        : user,
  };
}

let cachedTransporter: Transporter<SMTPTransport.SentMessageInfo> | null = null;
let cachedCredentialKey = "";

function getSmtpTransporter() {
  const cfg = resolveSmtpConfig();
  if (!cfg) {
    return null;
  }

  const key = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}:${cfg.pass.length}`;
  if (!cachedTransporter || cachedCredentialKey !== key) {
    cachedTransporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });
    cachedCredentialKey = key;
  }

  return { transporter: cachedTransporter, cfg };
}

function formatSmtpError(err: unknown): string {
  if (err && typeof err === "object") {
    const record = err as { code?: unknown; responseCode?: unknown; message?: unknown };
    if (record.code === "EAUTH" || record.responseCode === 535) {
      return "Email service authentication failed. Verify Gmail SMTP configuration.";
    }
    if (record.code === "ETIMEDOUT" || record.code === "ECONNECTION" || record.code === "ESOCKET") {
      return "Unable to reach Gmail SMTP server. Please try again shortly.";
    }
  }
  return "Email delivery could not be completed.";
}

function buildAdminNotificationHtml(data: EnquiryEmailData): string {
  const logoUrl = `${SITE_CONFIG.domain}${SITE_CONFIG.logo.full}`;
  const safeName = escapeHtml(data.name.trim());
  const safeEmail = escapeHtml(data.email.trim());
  const safePhone = getSafeDisplayValue(data.phone, "Not provided");
  const safeCompany = getSafeDisplayValue(data.company, "");
  const safeService = escapeHtml(data.serviceType.trim());
  const safeHire = data.hireType?.trim() ? escapeHtml(data.hireType.trim()) : "";
  const rawBudget = data.budgetRange?.trim() || "";
  const rawTimeline = data.timeline?.trim() || "";
  const safeBudget =
    rawBudget && rawBudget.toLowerCase() !== "not specified"
      ? escapeHtml(rawBudget)
      : "";
  const safeTimeline =
    rawTimeline && rawTimeline.toLowerCase() !== "not specified"
      ? escapeHtml(rawTimeline)
      : "";
  const safeDescription = escapeHtml(data.description.trim());
  const safeRef = escapeHtml(data.referenceNumber);
  const safeAttachment =
    data.attachmentUrl && /^https?:\/\//i.test(data.attachmentUrl.trim())
      ? escapeHtml(data.attachmentUrl.trim())
      : "";

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Plus Jakarta Sans', 'Segoe UI', Roboto, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px; color: #0B1B4D; background: #FFFFFF; border: 1px solid #dbeafe; border-radius: 12px;">
      <div style="border-bottom: 2px solid #0E4FCA; padding-bottom: 16px; margin-bottom: 20px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="width: 44px; vertical-align: middle;">
              <img src="${logoUrl}" alt="${escapeHtml(SITE_CONFIG.logo.alt)}" width="36" height="36" style="border-radius: 6px; object-fit: contain; display: block;" />
            </td>
            <td style="vertical-align: middle;">
              <h2 style="margin: 0; color: #0B1B4D; font-size: 18px;">New Quote &amp; Project Enquiry</h2>
              <p style="margin: 2px 0 0; font-size: 12px; font-family: monospace; color: #475569;">Reference: ${safeRef}</p>
            </td>
          </tr>
        </table>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
        <tr><td style="padding: 8px 0; color: #64748B; width: 150px;">Client Name:</td><td style="font-weight: 600; color: #0B1B4D;">${safeName}</td></tr>
        <tr><td style="padding: 8px 0; color: #64748B;">Email Address:</td><td><a href="mailto:${safeEmail}" style="color: #0E4FCA;">${safeEmail}</a></td></tr>
        <tr><td style="padding: 8px 0; color: #64748B;">Phone Number:</td><td style="color: #0B1B4D;">${safePhone}</td></tr>
        ${safeCompany ? `<tr><td style="padding: 8px 0; color: #64748B;">Company:</td><td>${safeCompany}</td></tr>` : ""}
        <tr><td style="padding: 8px 0; color: #64748B;">Service Required:</td><td style="font-weight: 600; color: #0E4FCA;">${safeService}</td></tr>
        ${safeHire ? `<tr><td style="padding: 8px 0; color: #64748B;">Hire Focus:</td><td style="font-weight: 600; color: #0B1B4D;">Hiring: ${safeHire}</td></tr>` : ""}
        ${safeBudget ? `<tr><td style="padding: 8px 0; color: #64748B;">Estimated Budget:</td><td>${safeBudget}</td></tr>` : ""}
        ${safeTimeline ? `<tr><td style="padding: 8px 0; color: #64748B;">Expected Timeline:</td><td>${safeTimeline}</td></tr>` : ""}
      </table>

      <div style="background: #EEF4FF; border: 1px solid #dbeafe; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
        <p style="margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #0E4FCA; font-weight: 600;">Project Description / Message</p>
        <p style="margin: 0; line-height: 1.6; font-size: 14px; color: #0B1B4D; white-space: pre-wrap;">${safeDescription}</p>
      </div>

      ${safeAttachment ? `<p style="font-size: 13px; margin-bottom: 16px;"><a href="${safeAttachment}" target="_blank" rel="noopener noreferrer" style="color: #0E4FCA; font-weight: 600;">View Attached Reference &rarr;</a></p>` : ""}

      <p style="margin-top: 24px; font-size: 12px; color: #64748B; border-top: 1px solid #e2e8f0; padding-top: 12px;">
        ${escapeHtml(SITE_CONFIG.name)} Lead Management &bull; ${escapeHtml(SITE_CONFIG.domain)}
      </p>
    </div>
  `;
}

function buildClientConfirmationHtml(data: EnquiryEmailData): string {
  const logoUrl = `${SITE_CONFIG.domain}${SITE_CONFIG.logo.full}`;
  const safeName = escapeHtml(data.name.trim());
  const safePhone = getSafeDisplayValue(data.phone, "Not provided");
  const safeService = escapeHtml(data.serviceType.trim());
  const safeHire = data.hireType?.trim() ? escapeHtml(data.hireType.trim()) : "";
  const rawBudget = data.budgetRange?.trim() || "";
  const rawTimeline = data.timeline?.trim() || "";
  const safeBudget =
    rawBudget && rawBudget.toLowerCase() !== "not specified"
      ? escapeHtml(rawBudget)
      : "";
  const safeTimeline =
    rawTimeline && rawTimeline.toLowerCase() !== "not specified"
      ? escapeHtml(rawTimeline)
      : "";
  const safeDescription = escapeHtml(data.description.trim());
  const safeRef = escapeHtml(data.referenceNumber);

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Plus Jakarta Sans', 'Segoe UI', Roboto, sans-serif; max-width: 620px; margin: 0 auto; padding: 32px 24px; color: #0B1B4D; background: #FFFFFF; border: 1px solid #dbeafe; border-radius: 12px;">
      <div style="border-bottom: 2px solid #0E4FCA; padding-bottom: 16px; margin-bottom: 24px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="width: 48px; vertical-align: middle;">
              <img src="${logoUrl}" alt="${escapeHtml(SITE_CONFIG.logo.alt)}" width="40" height="40" style="border-radius: 8px; object-fit: contain; display: block;" />
            </td>
            <td style="vertical-align: middle;">
              <h1 style="font-size: 20px; margin: 0; font-weight: 700; color: #0B1B4D;">${escapeHtml(SITE_CONFIG.name)}</h1>
              <p style="margin: 2px 0 0; font-size: 12px; color: #0E4FCA; font-weight: 500;">
                ${escapeHtml(SITE_CONFIG.tagline)}
              </p>
            </td>
          </tr>
        </table>
      </div>

      <p style="font-size: 16px; line-height: 1.6; margin-bottom: 16px;">
        Hi ${safeName},
      </p>

      <p style="font-size: 15px; line-height: 1.6; color: #475569; margin-bottom: 18px;">
        Thank you for reaching out to ${escapeHtml(SITE_CONFIG.name)} regarding your <strong>${safeService}</strong> request. We have received your enquiry under reference <strong style="color: #0E4FCA;">${safeRef}</strong>.
      </p>

      <p style="font-size: 15px; line-height: 1.6; color: #475569; margin-bottom: 24px;">
        Our design and engineering team reviews every brief carefully and will follow up with you within one business day.
      </p>

      <div style="background: #EEF4FF; border: 1px solid #dbeafe; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
        <p style="margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #0E4FCA; font-weight: 600;">Summary of Your Request</p>
        <p style="margin: 0; font-size: 13px; color: #0B1B4D; line-height: 1.7;">
          &bull; Service Required: <strong>${safeService}</strong><br/>
          ${safeHire ? `&bull; Hire Focus: <strong>${safeHire}</strong><br/>` : ""}
          &bull; Phone Number: <strong>${safePhone}</strong>
          ${safeBudget ? `<br/>&bull; Estimated Budget: <strong>${safeBudget}</strong>` : ""}
          ${safeTimeline ? `<br/>&bull; Expected Timeline: <strong>${safeTimeline}</strong>` : ""}
        </p>
        <p style="margin: 10px 0 0; font-size: 13px; color: #475569; line-height: 1.5; border-top: 1px solid #dbeafe; padding-top: 10px;">
          ${safeDescription}
        </p>
      </div>

      <p style="font-size: 14px; color: #475569; line-height: 1.6; margin-bottom: 0;">
        Best regards,<br/>
        <strong style="color: #0B1B4D;">The ${escapeHtml(SITE_CONFIG.name)} Team</strong><br/>
        <a href="${escapeHtml(SITE_CONFIG.domain)}" style="color: #0E4FCA;">${escapeHtml(SITE_CONFIG.domain)}</a>
      </p>
    </div>
  `;
}

function buildAdminEmailWrapper(title: string, subtitle: string, bodyHtml: string): string {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Plus Jakarta Sans', 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 28px 24px; color: #0B1B4D; background: #FFFFFF; border: 1px solid #dbeafe; border-radius: 14px;">
      <div style="border-bottom: 2px solid #0E4FCA; padding-bottom: 16px; margin-bottom: 24px;">
        <p style="margin: 0 0 4px; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #0E4FCA;">
          ${escapeHtml(SITE_CONFIG.name)} &bull; Admin Security
        </p>
        <h1 style="margin: 0; font-size: 20px; font-weight: 700; color: #0B1B4D;">${escapeHtml(title)}</h1>
        <p style="margin: 4px 0 0; font-size: 13px; color: #475569;">${escapeHtml(subtitle)}</p>
      </div>
      ${bodyHtml}
      <p style="margin-top: 28px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748B; line-height: 1.5;">
        This is an automated security notification from ${escapeHtml(SITE_CONFIG.name)}. Never share verification codes or password reset links with anyone.
      </p>
    </div>
  `;
}

export async function sendAdminOtpEmail(params: {
  to: string;
  name: string;
  otp: string;
  expiresMinutes?: number;
}): Promise<EmailSendResult> {
  const client = getSmtpTransporter();
  if (!client) {
    console.error("SMTP credentials are not configured for admin OTP.");
    return {
      success: false,
      error: "Email service is not configured. Contact your system administrator.",
    };
  }

  const expiresMinutes = params.expiresMinutes ?? 5;
  const safeName = escapeHtml(params.name.trim() || "Administrator");
  const safeOtp = escapeHtml(params.otp);

  const html = buildAdminEmailWrapper(
    "Administrator Sign-In Verification",
    "Use this one-time code to complete your login",
    `
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 18px;">
        Hello ${safeName},
      </p>
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 20px;">
        Enter the following 6-digit verification code on the ${escapeHtml(SITE_CONFIG.name)} admin verification screen. This code expires in <strong>${expiresMinutes} minutes</strong> and can only be used once.
      </p>
      <div style="background: #EEF4FF; border: 1px solid #bfdbfe; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 20px;">
        <span style="display: inline-block; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 32px; font-weight: 800; letter-spacing: 0.28em; color: #0B1B4D;">
          ${safeOtp}
        </span>
      </div>
      <p style="font-size: 13px; color: #64748B; line-height: 1.5; margin: 0;">
        If you did not attempt to sign in, someone may have entered your password. Reset your password immediately and alert a Super Admin.
      </p>
    `
  );

  try {
    const info = await client.transporter.sendMail({
      from: client.cfg.from,
      to: params.to.trim(),
      subject: `${params.otp} is your ${SITE_CONFIG.name} Admin verification code`,
      html,
    });

    return { success: Boolean(info.messageId), messageId: info.messageId };
  } catch (error) {
    console.error("Failed to send admin OTP email:", formatSmtpError(error));
    return { success: false, error: formatSmtpError(error) };
  }
}

export async function sendAdminInviteEmail(params: {
  to: string;
  name: string;
  role: string;
  invitedByName: string;
  setupUrl: string;
  expiresHours?: number;
}): Promise<EmailSendResult> {
  const client = getSmtpTransporter();
  if (!client) {
    return {
      success: false,
      error: "Email service is not configured.",
    };
  }

  const expiresHours = params.expiresHours ?? 24;
  const safeName = escapeHtml(params.name.trim());
  const safeEmail = escapeHtml(params.to.trim());
  const safeRole = escapeHtml(params.role);
  const safeInvitedBy = escapeHtml(params.invitedByName.trim());
  const safeUrl = escapeHtml(params.setupUrl);

  const html = buildAdminEmailWrapper(
    "You've Been Invited as an Administrator",
    `Complete your ${SITE_CONFIG.name} Admin account setup`,
    `
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px;">
        Hello ${safeName},
      </p>
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 18px;">
        <strong>${safeInvitedBy}</strong> has created an administrator account for you on the <strong>${escapeHtml(SITE_CONFIG.name)}</strong> Admin Portal.
      </p>
      <div style="background: #F6F9FF; border: 1px solid #dbeafe; border-radius: 10px; padding: 14px 16px; margin-bottom: 22px; font-size: 13px;">
        <div style="margin-bottom: 6px;"><span style="color: #64748B;">Account Email:</span> <strong style="color: #0B1B4D;">${safeEmail}</strong></div>
        <div><span style="color: #64748B;">Assigned Role:</span> <strong style="color: #0E4FCA;">${safeRole}</strong></div>
      </div>
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 22px;">
        Before accessing the dashboard, verify your email address and confirm your password using the secure link below (valid for <strong>${expiresHours} hours</strong>):
      </p>
      <div style="text-align: center; margin-bottom: 22px;">
        <a href="${safeUrl}" style="display: inline-block; background: #0E4FCA; color: #FFFFFF; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 26px; border-radius: 8px;">
          Verify Email &amp; Set Password
        </a>
      </div>
      <p style="font-size: 12px; color: #64748B; word-break: break-all; margin: 0;">
        If the button does not work, copy and paste this URL:<br/>
        <a href="${safeUrl}" style="color: #0E4FCA;">${safeUrl}</a>
      </p>
    `
  );

  try {
    const info = await client.transporter.sendMail({
      from: client.cfg.from,
      to: params.to.trim(),
      subject: `Administrator Account Invitation — ${SITE_CONFIG.name}`,
      html,
    });
    return { success: Boolean(info.messageId), messageId: info.messageId };
  } catch (error) {
    console.error("Failed to send admin invite email:", formatSmtpError(error));
    return { success: false, error: formatSmtpError(error) };
  }
}

export async function sendAdminPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
  expiresMinutes?: number;
}): Promise<EmailSendResult> {
  const client = getSmtpTransporter();
  if (!client) {
    return {
      success: false,
      error: "Email service is not configured.",
    };
  }

  const expiresMinutes = params.expiresMinutes ?? 15;
  const safeName = escapeHtml(params.name.trim() || "Administrator");
  const safeUrl = escapeHtml(params.resetUrl);

  const html = buildAdminEmailWrapper(
    "Reset Your Admin Password",
    "Secure one-time password reset request",
    `
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px;">
        Hello ${safeName},
      </p>
      <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 22px;">
        We received a request to reset the password for your ${escapeHtml(SITE_CONFIG.name)} administrator account. Click the button below within <strong>${expiresMinutes} minutes</strong> to choose a new password.
      </p>
      <div style="text-align: center; margin-bottom: 22px;">
        <a href="${safeUrl}" style="display: inline-block; background: #0E4FCA; color: #FFFFFF; font-size: 14px; font-weight: 600; text-decoration: none; padding: 12px 26px; border-radius: 8px;">
          Reset Password
        </a>
      </div>
      <p style="font-size: 12px; color: #64748B; word-break: break-all; margin: 0 0 14px;">
        Or copy this link into your browser:<br/>
        <a href="${safeUrl}" style="color: #0E4FCA;">${safeUrl}</a>
      </p>
      <p style="font-size: 13px; color: #64748B; line-height: 1.5; margin: 0;">
        If you did not request a password reset, you can safely ignore this email. Your current password remains unchanged.
      </p>
    `
  );

  try {
    const info = await client.transporter.sendMail({
      from: client.cfg.from,
      to: params.to.trim(),
      subject: `Password Reset Request — ${SITE_CONFIG.name} Admin`,
      html,
    });
    return { success: Boolean(info.messageId), messageId: info.messageId };
  } catch (error) {
    console.error("Failed to send password reset email:", formatSmtpError(error));
    return { success: false, error: formatSmtpError(error) };
  }
}

/**
 * Send internal notification email to Kreva Digital via Gmail SMTP.
 */
export async function sendStudioEnquiryNotification(
  data: EnquiryEmailData
): Promise<EmailSendResult> {
  const client = getSmtpTransporter();
  if (!client) {
    console.error("Gmail SMTP credentials are not configured.");
    return {
      success: false,
      error: "Gmail SMTP is not configured.",
    };
  }

  try {
    const info = await client.transporter.sendMail({
      from: `"${SITE_CONFIG.name} Inquiries" <${client.cfg.user}>`,
      to: client.cfg.notificationTo,
      replyTo: data.email.trim(),
      subject: `[New Enquiry] ${data.referenceNumber} — ${data.name.trim()} (${data.serviceType.trim()})`,
      html: buildAdminNotificationHtml(data),
    });

    return {
      success: Boolean(info.messageId),
      messageId: info.messageId,
    };
  } catch (error) {
    console.error("Failed to send admin enquiry email via Gmail SMTP:", formatSmtpError(error));
    return {
      success: false,
      error: formatSmtpError(error),
    };
  }
}

/**
 * Send automatic confirmation email to the customer via Gmail SMTP.
 */
export async function sendClientAutoReply(
  data: EnquiryEmailData
): Promise<EmailSendResult> {
  const client = getSmtpTransporter();
  if (!client) {
    console.error("Gmail SMTP credentials are not configured.");
    return {
      success: false,
      error: "Gmail SMTP is not configured.",
    };
  }

  try {
    const info = await client.transporter.sendMail({
      from: `"${SITE_CONFIG.name}" <${client.cfg.user}>`,
      to: data.email.trim(),
      replyTo: client.cfg.notificationTo,
      subject: `We received your enquiry — ${SITE_CONFIG.name} [${data.referenceNumber}]`,
      html: buildClientConfirmationHtml(data),
    });

    return {
      success: Boolean(info.messageId),
      messageId: info.messageId,
    };
  } catch (error) {
    console.error("Failed to send customer confirmation email via Gmail SMTP:", formatSmtpError(error));
    return {
      success: false,
      error: formatSmtpError(error),
    };
  }
}

/**
 * Send both admin enquiry notification and customer confirmation email via Gmail SMTP.
 */
export async function sendEnquiryEmails(
  data: EnquiryEmailData
): Promise<EnquiryEmailsResult> {
  const [adminResult, clientResult] = await Promise.all([
    sendStudioEnquiryNotification(data),
    sendClientAutoReply(data),
  ]);

  const success = adminResult.success && clientResult.success;
  const error = !success
    ? adminResult.error || clientResult.error || "Failed to deliver enquiry emails."
    : undefined;

  return {
    success,
    adminResult,
    clientResult,
    error,
  };
}
