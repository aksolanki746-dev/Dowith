import { CURRENT_TERMS_EFFECTIVE_DATE, CURRENT_TERMS_VERSION } from '../types/shopping';

export interface TermsPolicySection {
  number: number;
  title: string;
  intro?: string;
  bullets?: string[];
  paragraphs?: string[];
  numberedSteps?: string[];
}

export const DOWITH_TERMS_METADATA = {
  title: 'DoWith – Terms & Conditions and Community Safety Policy',
  version: CURRENT_TERMS_VERSION,
  effectiveDate: CURRENT_TERMS_EFFECTIVE_DATE,
  welcome:
    'Welcome to DoWith! By accessing and using DoWith, you agree to follow these Terms & Conditions.',
  closingStatement:
    'By selecting ACCEPT, you confirm that you have read and agree to these Terms & Conditions.'
};

export const DOWITH_TERMS_SECTIONS: TermsPolicySection[] = [
  {
    number: 1,
    title: 'Acceptance of Terms',
    intro:
      'All users must review and accept these Terms & Conditions before accessing the DoWith Home Page.',
    bullets: [
      'Accept: The user can continue to the Home Page.',
      'Decline: The account will be BLOCKED FOR LIFETIME across all DoWith customer and seller features.',
      'A declined user is permanently blocked for lifetime — ONLY the authorized DoWith account Owner can review and unblock the account.'
    ]
  },
  {
    number: 2,
    title: 'Prohibited Content',
    intro: 'DoWith strictly prohibits:',
    bullets: [
      'Sexually explicit or pornographic content.',
      'Sexual harassment or inappropriate sexual messages.',
      'Abusive, insulting or threatening language.',
      'Hate speech, harassment and discrimination.',
      'Violent threats or promotion of harmful activities.',
      'Illegal products and prohibited commercial activities.',
      'Spam, scams and misleading product information.',
      'Content that exploits, threatens or targets minors.'
    ]
  },
  {
    number: 3,
    title: 'Product Listing Rules',
    intro: 'All sellers must follow these rules when creating product listings.',
    paragraphs: [
      'Product photographs must NOT contain:',
      '• Pornographic or sexually explicit imagery.',
      '• Sexualized or inappropriate imagery.',
      '• Graphic violence.',
      '• Hate symbols or abusive content.',
      '• Illegal or prohibited products.',
      'Product descriptions must NOT contain:',
      '• Sexual or explicit language.',
      '• Abusive or threatening words.',
      '• Hate speech or harassment.',
      '• False, deceptive or misleading claims.',
      '• Spam or unrelated promotional content.'
    ]
  },
  {
    number: 4,
    title: 'Notification and Messaging Rules',
    intro: 'Sellers must communicate professionally with customers. Notifications must NOT contain:',
    bullets: [
      'Sexual or explicit messages.',
      'Abusive language.',
      'Threats or harassment.',
      'Hate speech.',
      'Violent threats.',
      'Spam or scams.'
    ],
    paragraphs: [
      'All customer notifications must relate to legitimate orders, shipping, delivery, customer support or relevant shopping information.'
    ]
  },
  {
    number: 5,
    title: 'Account Suspension Policy',
    intro:
      'DoWith uses automated content moderation and administrator review. When a serious or repeated violation is detected:',
    numberedSteps: [
      'The system may automatically restrict the account.',
      'The user will receive a notification explaining the restriction.',
      'The account will remain restricted until the owner reviews the case.',
      'Only an authorized DoWith owner/admin can restore access.',
      'Users may submit an appeal through the designated support process.'
    ],
    paragraphs: [
      'Automated detection should consider context and avoid treating ordinary, harmless words as violations.'
    ]
  },
  {
    number: 6,
    title: 'Seller Responsibilities',
    intro: 'Sellers are responsible for:',
    bullets: [
      'Accurate product information.',
      'Genuine product photographs.',
      'Professional customer communication.',
      'Proper order processing.',
      'Honest pricing.',
      'Following DoWith shipping and return policies.'
    ]
  },
  {
    number: 7,
    title: 'COD Orders and Delivery',
    paragraphs: [
      'Cash on Delivery orders must be genuine.',
      'Customers should provide accurate delivery information and accept responsibility for placing legitimate orders.',
      'Shipping, delivery, cancellation and return conditions will be displayed according to the applicable DoWith policies.'
    ]
  },
  {
    number: 8,
    title: 'Privacy and Security',
    paragraphs: [
      'DoWith must protect user account information and personal data.',
      'Passwords, PINs, authentication credentials and private account information must not be exposed to other users.'
    ]
  },
  {
    number: 9,
    title: 'Changes to These Terms',
    paragraphs: [
      'DoWith may update these Terms & Conditions when necessary.',
      'Users must be informed about material changes and asked to accept the updated terms where required.'
    ]
  },
  {
    number: 10,
    title: 'Contact and Appeals',
    paragraphs: [
      'Users may contact DoWith support or use the available appeal process if they believe their account was restricted incorrectly.'
    ]
  }
];
