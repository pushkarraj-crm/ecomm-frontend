// Undecided legal details stay visible placeholders until the owner fills them in.
export const PLACEHOLDERS = [
  '[Legal entity name]',
  '[Registered address]',
  '[Support email]',
  '[Support phone]',
  '[Grievance officer name and contact]',
  '[GSTIN]',
];

const contact = {
  heading: 'Contact us',
  paragraphs: [
    'Write to us at [Support email] or call [Support phone].',
    'Registered address: [Registered address].',
  ],
};
const grievance = {
  heading: 'Grievance officer',
  paragraphs: [
    'If you have a complaint about your data, an order or a listing, contact our grievance officer: [Grievance officer name and contact].',
    'We acknowledge complaints within 48 hours and aim to resolve them within one month.',
  ],
};

export const policyPages = {
  about: {
    title: 'About Prigamart',
    description:
      'Prigamart is an online marketplace where independent sellers list products and we book delivery for every order.',
    sections: [
      {
        heading: 'Who we are',
        paragraphs: [
          'Prigamart is a marketplace run by [Legal entity name] (GSTIN: [GSTIN]). Independent sellers list their products on Prigamart, and we help you find, buy and receive them.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'Sellers list and pack their own products. Prigamart books the courier and tracks your delivery.',
          'The price you see includes delivery. Delivery is free and there is no extra fee for Cash on Delivery.',
        ],
      },
      contact,
    ],
  },
  'return-policy': {
    title: 'Order Cancellation & Return Policy',
    description: 'Check when you can cancel a shipment, request an eligible return, or track a refund on Prigamart.',
    sections: [
      {
        heading: 'Cancelling before dispatch',
        paragraphs: [
          'You can request cancellation while the shipment is still pending dispatch. Open My Orders, select the shipment and choose Request cancellation if available. Your request goes for review.',
        ],
      },
      {
        heading: 'How to request a return',
        paragraphs: [
          'Open My Orders and select the delivered shipment. Under Get help with this shipment, choose Request return if available, explain the issue and submit it for review.',
          'If you received a damaged, wrong or incomplete item, or need help with a shipment that contains items with different return rules, contact the Help Centre with your order reference.',
        ],
      },
      {
        heading: 'Return window',
        paragraphs: [
          'The return window is set per category. A product may have a shorter window, or no returns at all, but never a longer one.',
          'The exact window for each product (for example, a 7-day return or exchange, or no returns) is shown on its product page. Please check it before you buy.',
        ],
      },
      {
        heading: 'What can be returned',
        paragraphs: [
          'Items must be unused, with tags attached and in their original packaging.',
          'Products marked "No returns" cannot be returned or exchanged.',
        ],
      },
      {
        heading: 'Refunds',
        paragraphs: [
          'Approved refunds for prepaid orders go to the original payment method.',
          'Cash on Delivery orders are refunded to your bank account. We will ask you for the account details when you raise the return.',
        ],
      },
      {
        heading: 'Track your request',
        paragraphs: ['Open the shipment in My Orders for the latest request and refund updates.'],
      },
    ],
  },
  'cancellation-policy': {
    title: 'Cancellation Policy',
    description: 'Learn how to request cancellation before dispatch and check approval and refund updates in My Orders.',
    sections: [
      {
        heading: 'When you can request cancellation',
        paragraphs: [
          'You can request cancellation before dispatch for an eligible paid order or a pending Cash on Delivery order. If your order has multiple shipments, the request applies to all items in the selected shipment.',
          'If the shipment has already been dispatched, use the Help Centre for assistance. If it has been delivered, check its return eligibility.',
        ],
      },
      {
        heading: 'How to submit a request',
        paragraphs: [
          'Sign in and open My Orders. Select the order and shipment, choose Request cancellation, review the items, select a reason and submit your request.',
          'Check the order details for the decision. A submitted request is reviewed before the shipment status or payment changes.',
        ],
      },
      {
        heading: 'What happens to your payment',
        paragraphs: [
          'If a cancellation is approved for a paid shipment, check its refund status in My Orders. For an unpaid Cash on Delivery shipment, there is no payment to refund.',
        ],
      },
    ],
  },
  'privacy-policy': {
    title: 'Privacy policy',
    description: 'What personal data Prigamart collects and how it is used.',
    sections: [
      {
        heading: 'Who is responsible',
        paragraphs: ['Prigamart is operated by [Legal entity name], [Registered address].'],
      },
      {
        heading: 'What we collect',
        paragraphs: [
          'Your name, email, phone number, delivery addresses, order history and wishlist.',
          'Basic device and usage data that helps keep the site working and secure.',
        ],
      },
      {
        heading: 'How we use it',
        paragraphs: [
          'To process orders, arrange delivery, handle returns and refunds, and support you.',
          'We share your name, phone number and delivery address with the seller and the courier only as needed to fulfil your order.',
        ],
      },
      {
        heading: 'Payments',
        paragraphs: [
          'Online payments are processed by PayU. Prigamart does not store your card details.',
        ],
      },
      {
        heading: 'Your choices',
        paragraphs: [
          'You can view or update your details in your account. To ask for correction or deletion of your data, write to [Support email].',
        ],
      },
      grievance,
    ],
  },
  'terms-policy': {
    title: 'Terms and conditions',
    description: 'The terms for using Prigamart and buying from sellers on it.',
    sections: [
      {
        heading: 'About these terms',
        paragraphs: [
          'Prigamart is operated by [Legal entity name], [Registered address] (GSTIN: [GSTIN]). By using the site you agree to these terms.',
        ],
      },
      {
        heading: 'Marketplace',
        paragraphs: [
          'Products are listed and fulfilled by independent sellers. Prigamart provides the platform, books couriers and tracks delivery.',
        ],
      },
      {
        heading: 'Prices and payment',
        paragraphs: [
          'Prices are in Indian rupees and include delivery. There is no fee for Cash on Delivery.',
          'Online payments are processed by PayU. Coupons may be funded by Prigamart or by a seller, and are subject to their own conditions.',
        ],
      },
      {
        heading: 'Returns',
        paragraphs: [
          'Returns and refunds follow our returns policy and the return window shown on each product page.',
        ],
      },
      {
        heading: 'Your account',
        paragraphs: [
          'Keep your login details safe and give us correct information. We may suspend accounts that misuse the site.',
        ],
      },
      contact,
      grievance,
    ],
  },
};
