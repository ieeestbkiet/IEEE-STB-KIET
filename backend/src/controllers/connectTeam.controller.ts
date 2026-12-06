import { Response } from 'express';
import nodemailer from 'nodemailer';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { TeamMessage, MessageAudience, MessagePriority } from '../models/TeamMessage';
import { EmailCampaign, EmailAudienceType } from '../models/EmailCampaign';
import { Member } from '../models/Member';
import { logAudit } from '../utils/auditLogger';
import { isValidObjectId } from '../utils/queryUtils';

const OFFICIAL_SENDER_EMAIL = 'ieee_stb@kiet.edu';

const KIET_CAMPUS_LISTS = [
  { key: 'kietians', email: 'kietians@kiet.edu', label: 'KIET Students List (kietians@kiet.edu)' },
  {
    key: 'students_kiet',
    email: 'students_kiet@kiet.edu',
    label: 'KIET Official Students Group (students_kiet@kiet.edu)',
  },
] as const;

const PROTECTED_CAMPUS_EMAILS = new Set<string>(KIET_CAMPUS_LISTS.map((l) => l.email));

const escapeHtml = (input: string): string =>
  input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const sanitizeHttpUrl = (raw?: string): string => {
  if (!raw || !raw.trim()) return '';
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
};

const buildBrandedEmailHtml = (
  subject: string,
  body: string,
  ctaLabel?: string,
  ctaUrl?: string
): string => {
  const safeSubject = escapeHtml(subject);
  const formattedBody = escapeHtml(body).replace(/\n/g, '<br />');
  const safeCtaUrl = sanitizeHttpUrl(ctaUrl);
  const safeCtaLabel = escapeHtml((ctaLabel || 'Learn More').trim());

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#e8edf5; padding:32px 16px;">
      <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:20px; overflow:hidden; border:1px solid #d7e2f0; box-shadow:0 12px 32px rgba(0,45,98,0.08);">
        <div style="background:linear-gradient(135deg,#00629b,#0072ce); padding:24px 28px; color:#ffffff;">
          <p style="margin:0; font-size:11px; letter-spacing:2px; text-transform:uppercase; font-weight:700; opacity:0.85;">
            IEEE Student Branch (STB11398) · KIET Deemed to be University
          </p>
          <h1 style="margin:8px 0 0; font-size:20px; line-height:1.35; font-weight:800;">
            ${safeSubject}
          </h1>
        </div>
        <div style="padding:28px; color:#1e293b; font-size:14px; line-height:1.7;">
          ${formattedBody}
          ${
            safeCtaUrl
              ? `<div style="margin-top:24px;">
                  <a href="${escapeHtml(safeCtaUrl)}" style="display:inline-block; background:#00629b; color:#ffffff; text-decoration:none; padding:11px 22px; border-radius:10px; font-weight:700; font-size:13px;">
                    ${safeCtaLabel} →
                  </a>
                </div>`
              : ''
          }
        </div>
        <div style="padding:18px 28px; background:#f8fafc; border-top:1px solid #e2e8f0; font-size:12px; color:#64748b;">
          <p style="margin:0; font-weight:700; color:#00629b;">IEEE Student Branch KIET</p>
          <p style="margin:4px 0 0;">Official Email: <a href="mailto:${OFFICIAL_SENDER_EMAIL}" style="color:#00629b;">${OFFICIAL_SENDER_EMAIL}</a></p>
        </div>
      </div>
    </div>
  `.trim();
};

const buildGmailComposeUrl = (recipients: string[], subject: string, body: string): string => {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: recipients.join(','),
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
};

const isSmtpConfigured = (): boolean => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

const createSmtpTransporter = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

const resolveEmailRecipients = async (
  audienceType: EmailAudienceType,
  customEmailsRaw?: string
): Promise<string[]> => {
  if (audienceType === 'kietians') return ['kietians@kiet.edu'];
  if (audienceType === 'students_kiet') return ['students_kiet@kiet.edu'];
  if (audienceType === 'both_kiet_lists') return ['kietians@kiet.edu', 'students_kiet@kiet.edu'];

  if (audienceType === 'all_members' || audienceType === 'core_members') {
    const filter: any = { isActive: true, email: { $exists: true, $ne: '' } };
    if (audienceType === 'core_members') filter.tier = 'core_team';
    const members = await Member.find(filter).select('email').lean();
    return Array.from(
      new Set(
        members
          .map((m) => (m.email || '').toLowerCase().trim())
          .filter((email) => email.includes('@'))
      )
    );
  }

  if (!customEmailsRaw) return [];
  const parsed = customEmailsRaw
    .split(/[\s,;]+/)
    .map((e) => e.toLowerCase().trim())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  return Array.from(new Set(parsed));
};

// ============================================================================
// SUPER ADMIN: IN-APP TEAM MESSAGES
// ============================================================================

export const getTeamMessagesAdmin = async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const [messages, members] = await Promise.all([
      TeamMessage.find().sort({ createdAt: -1 }).lean(),
      Member.find({ isActive: true })
        .select('name designation tier email department membershipId photoUrl orderIndex')
        .sort({ tier: 1, orderIndex: 1, name: 1 })
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: { messages, members },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

interface AnnouncementEmailStatus {
  requested: boolean;
  smtpConfigured: boolean;
  sentViaSmtp: boolean;
  recipientEmailCount: number;
  recipientEmails: string[];
  gmailComposeUrl?: string;
  campaignId?: string;
  error?: string;
}

/**
 * Dispatches an email copy for a published team announcement via SMTP when configured,
 * otherwise builds a prefilled Gmail compose link and records the EmailCampaign audit log.
 */
async function dispatchAnnouncementEmail(params: {
  title: string;
  body: string;
  audience: MessageAudience;
  priority: MessagePriority;
  recipientEmails: string[];
  user?: AuthenticatedRequest['user'];
}): Promise<AnnouncementEmailStatus> {
  const { title, body, audience, priority, recipientEmails, user } = params;
  const smtpConfigured = isSmtpConfigured();

  if (recipientEmails.length === 0) {
    return {
      requested: true,
      smtpConfigured,
      sentViaSmtp: false,
      recipientEmailCount: 0,
      recipientEmails: [],
    };
  }

  const priorityPrefix =
    priority === 'urgent' ? '[URGENT] ' : priority === 'important' ? '[Important] ' : '';
  const emailSubject = `${priorityPrefix}${title}`;
  const dashboardUrl = `${process.env.FRONTEND_URL || 'https://ieee-stb-kiet-eight.vercel.app'}/dashboard`;
  const priorityLabel =
    priority === 'urgent'
      ? 'URGENT TEAM ANNOUNCEMENT'
      : priority === 'important'
      ? 'IMPORTANT TEAM ANNOUNCEMENT'
      : 'TEAM ANNOUNCEMENT';
  const emailPlainBody = `${priorityLabel} — IEEE Student Branch KIET (STB11398)\n\n${body}\n\nView & acknowledge this announcement in your Member Dashboard:\n${dashboardUrl}`;
  const htmlBody = buildBrandedEmailHtml(
    emailSubject,
    body,
    'Open Member Dashboard',
    dashboardUrl
  );
  const campaignAudience = audience === 'selected_members' ? 'custom' : audience;
  const senderEmail = smtpConfigured
    ? process.env.SMTP_FROM_EMAIL || process.env.SMTP_FROM || process.env.SMTP_USER || OFFICIAL_SENDER_EMAIL
    : OFFICIAL_SENDER_EMAIL;

  let deliveryMethod: 'smtp' | 'gmail_draft' = smtpConfigured ? 'smtp' : 'gmail_draft';
  let status: 'sent' | 'failed' | 'draft_opened' = smtpConfigured ? 'sent' : 'draft_opened';
  let errorMessage = '';
  let gmailComposeUrl: string | undefined;

  if (smtpConfigured) {
    try {
      const transporter = createSmtpTransporter();
      await transporter.sendMail({
        from: `"IEEE Student Branch KIET" <${senderEmail}>`,
        to: recipientEmails.length === 1 ? recipientEmails[0] : senderEmail,
        bcc: recipientEmails.length > 1 ? recipientEmails : undefined,
        replyTo: OFFICIAL_SENDER_EMAIL,
        subject: emailSubject,
        text: emailPlainBody,
        html: htmlBody,
      });
    } catch (smtpError: any) {
      status = 'failed';
      errorMessage = smtpError?.message || 'SMTP delivery failed';
      gmailComposeUrl = buildGmailComposeUrl(recipientEmails, emailSubject, emailPlainBody);
    }
  } else {
    gmailComposeUrl = buildGmailComposeUrl(recipientEmails, emailSubject, emailPlainBody);
  }

  const campaign = await EmailCampaign.create({
    subject: emailSubject,
    textBody: emailPlainBody,
    htmlBody,
    audienceType: campaignAudience,
    toAddresses: recipientEmails,
    senderEmail,
    deliveryMethod,
    status,
    errorMessage,
    createdBy: user?._id,
    createdByName: user?.name || 'Super Admin',
    createdByEmail: user?.email || '',
  });

  return {
    requested: true,
    smtpConfigured,
    sentViaSmtp: status === 'sent',
    recipientEmailCount: recipientEmails.length,
    recipientEmails,
    gmailComposeUrl,
    campaignId: (campaign._id as any).toString(),
    error: errorMessage || undefined,
  };
}

export const createTeamMessage = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, body, audience, priority, memberIds, sendEmail } = req.body as {
      title?: string;
      body?: string;
      audience?: MessageAudience;
      priority?: MessagePriority;
      memberIds?: string[];
      sendEmail?: boolean;
    };

    if (!title?.trim() || !body?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message title and content are required',
      });
    }

    const resolvedAudience: MessageAudience =
      audience === 'core_members' || audience === 'selected_members' ? audience : 'all_members';
    const resolvedPriority: MessagePriority =
      priority === 'important' || priority === 'urgent' ? priority : 'normal';
    const shouldSendEmail = Boolean(sendEmail);

    let targetMembers: any[] = [];
    if (resolvedAudience === 'selected_members') {
      const validIds = Array.isArray(memberIds) ? memberIds.filter(isValidObjectId) : [];
      if (validIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Please select at least one valid member recipient',
        });
      }
      targetMembers = await Member.find({ _id: { $in: validIds }, isActive: true }).lean();
    } else if (resolvedAudience === 'core_members') {
      targetMembers = await Member.find({ tier: 'core_team', isActive: true }).lean();
    } else {
      targetMembers = await Member.find({ isActive: true }).lean();
    }

    const recipientMemberIds = targetMembers.map((m) => m._id);
    const recipientEmails = Array.from(
      new Set(
        targetMembers
          .map((m) => (m.email || '').toLowerCase().trim())
          .filter((e) => Boolean(e))
      )
    );

    const msg = await TeamMessage.create({
      title: title.trim(),
      body: body.trim(),
      audience: resolvedAudience,
      priority: resolvedPriority,
      recipientMemberIds,
      recipientEmails,
      recipientCount: targetMembers.length,
      emailSent: false,
      emailDeliveryMethod: 'none',
      emailRecipientCount: 0,
      createdBy: req.user?._id,
      createdByName: req.user?.name || 'Super Admin',
      createdByEmail: req.user?.email || '',
    });

    let emailStatus: AnnouncementEmailStatus = {
      requested: false,
      smtpConfigured: isSmtpConfigured(),
      sentViaSmtp: false,
      recipientEmailCount: recipientEmails.length,
      recipientEmails,
    };

    if (shouldSendEmail) {
      emailStatus = await dispatchAnnouncementEmail({
        title: title.trim(),
        body: body.trim(),
        audience: resolvedAudience,
        priority: resolvedPriority,
        recipientEmails,
        user: req.user,
      });

      if (recipientEmails.length > 0) {
        msg.emailSent = emailStatus.sentViaSmtp;
        msg.emailDeliveryMethod = emailStatus.sentViaSmtp ? 'smtp' : 'gmail_draft';
        msg.emailRecipientCount = recipientEmails.length;
        await msg.save();
      }
    }

    await logAudit(req, 'CREATE', 'connect_team', (msg._id as any).toString(), {
      title: msg.title,
      audience: resolvedAudience,
      recipientCount: targetMembers.length,
      emailRequested: shouldSendEmail,
      emailSentViaSmtp: emailStatus.sentViaSmtp,
    });

    const responseMessage = !shouldSendEmail
      ? 'In-app team message dispatched'
      : recipientEmails.length === 0
      ? 'In-app message published (no email addresses found for selected recipients)'
      : emailStatus.sentViaSmtp
      ? `In-app announcement published & email sent to ${recipientEmails.length} recipient(s)`
      : emailStatus.error
      ? 'In-app announcement published; SMTP failed, Gmail draft prepared'
      : 'In-app announcement published & Gmail compose draft prepared';

    return res.status(201).json({
      success: true,
      message: responseMessage,
      data: msg,
      emailStatus,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteTeamMessage = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }
    const msg = await TeamMessage.findByIdAndDelete(id);
    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    await logAudit(req, 'DELETE', 'connect_team', id, { title: msg.title });
    return res.status(200).json({ success: true, message: 'Message deleted' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================================================
// MEMBERS & CORE LEADS: IN-APP INBOX & RECEIPTS
// ============================================================================

const resolveInboxMessagesForUser = async (req: AuthenticatedRequest) => {
  const userEmail = (req.user?.email || '').toLowerCase().trim();
  const memberDoc = userEmail ? await Member.findOne({ email: userEmail }).lean() : null;
  const isCoreLead = Boolean(
    memberDoc?.tier === 'core_team' || req.user?.isSuperAdmin || req.user?.role
  );

  const orConditions: any[] = [{ audience: 'all_members' }];
  if (isCoreLead) {
    orConditions.push({ audience: 'core_members' });
  }
  if (userEmail) {
    orConditions.push({ recipientEmails: userEmail });
  }
  if (memberDoc) {
    orConditions.push({ recipientMemberIds: memberDoc._id });
  }

  const rawMessages = await TeamMessage.find({ $or: orConditions })
    .sort({ createdAt: -1 })
    .limit(40)
    .lean();

  const messages = rawMessages.map((msg) => {
    const readEntry = msg.readBy?.find((r) => r.email === userEmail);
    const ackEntry = msg.acknowledgedBy?.find((a) => a.email === userEmail);
    return {
      _id: msg._id,
      title: msg.title,
      body: msg.body,
      audience: msg.audience,
      priority: msg.priority,
      createdByName: msg.createdByName,
      createdByEmail: msg.createdByEmail,
      createdAt: msg.createdAt,
      isRead: Boolean(readEntry),
      readAt: readEntry?.at || null,
      isAcknowledged: Boolean(ackEntry),
      acknowledgedAt: ackEntry?.at || null,
    };
  });

  const unreadCount = messages.filter((m) => !m.isRead).length;
  return { messages, unreadCount, userEmail };
};

export const getMyInbox = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const { messages, unreadCount } = await resolveInboxMessagesForUser(req);
    return res.status(200).json({
      success: true,
      data: { messages, unreadCount },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const markMessageRead = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }
    const { messages, userEmail } = await resolveInboxMessagesForUser(req);
    if (!messages.some((m) => String(m._id) === String(id))) {
      return res.status(403).json({ success: false, message: 'Not authorized for this message' });
    }

    const msg = await TeamMessage.findById(id);
    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    if (!msg.readBy.some((r) => r.email === userEmail)) {
      msg.readBy.push({
        userId: req.user._id as any,
        email: userEmail,
        name: req.user.name,
        at: new Date(),
      });
      await msg.save();
    }

    return res.status(200).json({ success: true, message: 'Marked as read' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const acknowledgeMessage = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }
    const { messages, userEmail } = await resolveInboxMessagesForUser(req);
    if (!messages.some((m) => String(m._id) === String(id))) {
      return res.status(403).json({ success: false, message: 'Not authorized for this message' });
    }

    const msg = await TeamMessage.findById(id);
    if (!msg) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }

    const receipt = {
      userId: req.user._id as any,
      email: userEmail,
      name: req.user.name,
      at: new Date(),
    };

    if (!msg.readBy.some((r) => r.email === userEmail)) {
      msg.readBy.push(receipt);
    }
    if (!msg.acknowledgedBy.some((a) => a.email === userEmail)) {
      msg.acknowledgedBy.push(receipt);
    }

    await msg.save();
    return res.status(200).json({ success: true, message: 'Message acknowledged' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================================================
// SUPER ADMIN: KIET EMAIL ENGINE
// ============================================================================

export const getEmailEngineStatus = async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const campaigns = await EmailCampaign.find().sort({ createdAt: -1 }).limit(20).lean();
    return res.status(200).json({
      success: true,
      data: {
        smtpConfigured: isSmtpConfigured(),
        senderEmail: process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER || OFFICIAL_SENDER_EMAIL,
        campusLists: KIET_CAMPUS_LISTS,
        campaigns,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const composeOrSendEmail = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      mode,
      audienceType,
      customEmails,
      testRecipientEmail,
      subject,
      body,
      ctaLabel,
      ctaUrl,
      confirmCampusBroadcast,
    } = req.body as {
      mode?: 'test_email' | 'record_gmail_draft' | 'live_broadcast' | 'preview';
      audienceType?: EmailAudienceType;
      customEmails?: string;
      testRecipientEmail?: string;
      subject?: string;
      body?: string;
      ctaLabel?: string;
      ctaUrl?: string;
      confirmCampusBroadcast?: boolean;
    };

    if (!subject?.trim() || !body?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email subject and message body are required',
      });
    }

    const safeAudience: EmailAudienceType = audienceType || 'both_kiet_lists';
    const htmlBody = buildBrandedEmailHtml(subject.trim(), body.trim(), ctaLabel, ctaUrl);
    const plainBody = ctaUrl && sanitizeHttpUrl(ctaUrl)
      ? `${body.trim()}\n\n${(ctaLabel || 'Open Link').trim()}: ${sanitizeHttpUrl(ctaUrl)}`
      : body.trim();
    const senderEmail = process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER || OFFICIAL_SENDER_EMAIL;

    // 1. Preview only (zero network mail dispatched)
    if (mode === 'preview') {
      const targetList = await resolveEmailRecipients(safeAudience, customEmails);
      return res.status(200).json({
        success: true,
        data: {
          toAddresses: targetList,
          htmlPreview: htmlBody,
          gmailComposeUrl: buildGmailComposeUrl(targetList, subject.trim(), plainBody),
          smtpConfigured: isSmtpConfigured(),
        },
      });
    }

    // 2. Test-only preview email (explicitly blocks campus broadcast lists)
    if (mode === 'test_email') {
      const cleanTestEmail = (testRecipientEmail || req.user?.email || '').toLowerCase().trim();
      if (!cleanTestEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTestEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid personal test email address.',
        });
      }
      if (PROTECTED_CAMPUS_EMAILS.has(cleanTestEmail)) {
        return res.status(400).json({
          success: false,
          message:
            'Safety lock: Test emails cannot target campus distribution lists (kietians@kiet.edu or students_kiet@kiet.edu).',
        });
      }

      const gmailUrl = buildGmailComposeUrl([cleanTestEmail], `[TEST] ${subject.trim()}`, plainBody);
      if (!isSmtpConfigured()) {
        return res.status(200).json({
          success: true,
          smtpConfigured: false,
          message:
            'SMTP credentials are not configured yet on the backend server. You can preview the draft or open it directly in Gmail.',
          data: {
            toAddresses: [cleanTestEmail],
            gmailComposeUrl: gmailUrl,
            htmlPreview: htmlBody,
          },
        });
      }

      try {
        const transporter = createSmtpTransporter();
        await transporter.sendMail({
          from: `"IEEE Student Branch KIET" <${senderEmail}>`,
          to: cleanTestEmail,
          replyTo: OFFICIAL_SENDER_EMAIL,
          subject: `[TEST] ${subject.trim()}`,
          text: plainBody,
          html: htmlBody,
        });
      } catch (smtpErr: any) {
        return res.status(502).json({
          success: false,
          smtpConfigured: true,
          message: `SMTP delivery failed (${smtpErr?.message || 'check SMTP credentials'}). Open in Gmail instead.`,
          data: { gmailComposeUrl: gmailUrl, toAddresses: [cleanTestEmail], htmlPreview: htmlBody },
        });
      }

      const campaign = await EmailCampaign.create({
        subject: `[TEST] ${subject.trim()}`,
        textBody: plainBody,
        htmlBody,
        audienceType: 'custom',
        toAddresses: [cleanTestEmail],
        senderEmail,
        deliveryMethod: 'test_preview',
        status: 'test_sent',
        createdBy: req.user?._id,
        createdByName: req.user?.name || 'Super Admin',
        createdByEmail: req.user?.email || '',
      });

      return res.status(200).json({
        success: true,
        smtpConfigured: true,
        message: `Test preview email sent only to ${cleanTestEmail}.`,
        data: campaign,
      });
    }

    // Resolve audience recipients
    const toAddresses = await resolveEmailRecipients(safeAudience, customEmails);
    if (toAddresses.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid recipient email addresses resolved for this audience.',
      });
    }

    const gmailUrl = buildGmailComposeUrl(toAddresses, subject.trim(), plainBody);

    // 3. Record Gmail composer launch (zero SMTP sent)
    if (mode === 'record_gmail_draft') {
      const campaign = await EmailCampaign.create({
        subject: subject.trim(),
        textBody: plainBody,
        htmlBody,
        audienceType: safeAudience,
        toAddresses,
        senderEmail: OFFICIAL_SENDER_EMAIL,
        deliveryMethod: 'gmail_draft',
        status: 'draft_opened',
        createdBy: req.user?._id,
        createdByName: req.user?.name || 'Super Admin',
        createdByEmail: req.user?.email || '',
      });

      await logAudit(req, 'CREATE', 'connect_team_email', (campaign._id as any).toString(), {
        deliveryMethod: 'gmail_draft',
        audienceType: safeAudience,
        toAddresses,
      });

      return res.status(201).json({
        success: true,
        message: 'Gmail composer draft prepared.',
        data: { campaign, gmailComposeUrl: gmailUrl, htmlPreview: htmlBody },
      });
    }

    // 4. Live SMTP broadcast (requires explicit campus confirmation when mailing ITS lists)
    const hitsCampusList = toAddresses.some((addr) => PROTECTED_CAMPUS_EMAILS.has(addr));
    if (hitsCampusList && confirmCampusBroadcast !== true) {
      return res.status(400).json({
        success: false,
        message:
          'Explicit confirmation is required before sending to KIET student mailing lists (kietians@kiet.edu / students_kiet@kiet.edu).',
      });
    }

    if (!isSmtpConfigured()) {
      return res.status(422).json({
        success: false,
        smtpConfigured: false,
        message:
          'SMTP credentials (SMTP_USER / SMTP_PASS) are not configured on the backend server. Use "Open in Gmail (ieee_stb@kiet.edu)" to send directly from your logged-in Gmail account.',
        data: { gmailComposeUrl: gmailUrl, toAddresses, htmlPreview: htmlBody },
      });
    }

    try {
      const transporter = createSmtpTransporter();
      await transporter.sendMail({
        from: `"IEEE Student Branch KIET" <${senderEmail}>`,
        to: toAddresses.length <= 2 ? toAddresses.join(', ') : senderEmail,
        bcc: toAddresses.length > 2 ? toAddresses : undefined,
        replyTo: OFFICIAL_SENDER_EMAIL,
        subject: subject.trim(),
        text: plainBody,
        html: htmlBody,
      });
    } catch (smtpErr: any) {
      const errorMessage = smtpErr?.message || 'SMTP broadcast failed';
      await EmailCampaign.create({
        subject: subject.trim(),
        textBody: plainBody,
        htmlBody,
        audienceType: safeAudience,
        toAddresses,
        senderEmail,
        deliveryMethod: 'smtp',
        status: 'failed',
        errorMessage,
        createdBy: req.user?._id,
        createdByName: req.user?.name || 'Super Admin',
        createdByEmail: req.user?.email || '',
      });
      return res.status(502).json({
        success: false,
        smtpConfigured: true,
        message: `SMTP broadcast failed (${errorMessage}). Use "Open in Gmail (ieee_stb@kiet.edu)" instead.`,
        data: { gmailComposeUrl: gmailUrl, toAddresses, htmlPreview: htmlBody },
      });
    }

    const campaign = await EmailCampaign.create({
      subject: subject.trim(),
      textBody: plainBody,
      htmlBody,
      audienceType: safeAudience,
      toAddresses,
      senderEmail,
      deliveryMethod: 'smtp',
      status: 'sent',
      createdBy: req.user?._id,
      createdByName: req.user?.name || 'Super Admin',
      createdByEmail: req.user?.email || '',
    });

    await logAudit(req, 'PUBLISH', 'connect_team_email', (campaign._id as any).toString(), {
      deliveryMethod: 'smtp',
      audienceType: safeAudience,
      recipientCount: toAddresses.length,
    });

    return res.status(200).json({
      success: true,
      smtpConfigured: true,
      message: `Email broadcast sent via ${senderEmail} to ${toAddresses.length} recipient(s).`,
      data: campaign,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
