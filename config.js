/* Woofkit config — the only file you edit to change hosts or links. */
window.WOOFKIT = {
  // Tip jar. Paste any Razorpay payment page, Buy Me a Coffee, Ko-fi or UPI link.
  // Leave "" and the buttons still render, pointing at support.html, which explains
  // the options and stays usable with no link set.
  support: {
    // one link per button, so each can point somewhere different.
    // Leave any of them "" and that button explains itself instead of linking.
    upi: '',        // a UPI deep link or payment page
    razorpay: '',   // a Razorpay payment page
    intl: '',       // Buy Me a Coffee / Ko-fi, for cards outside India
    label: 'Buy me a coffee',
    note: ''
  },

  // Legal pages. One place for the contact address used by terms, privacy,
  // disclaimer and takedown. Leave "" and the pages say it is being set up;
  // paste an address and all four show it at once.
  legal: {
    contact: ''
  }
};
