/** Whether a value's control is ticked: a native input's `checked`, or `aria-checked` on a control that
 *  is a button with the role (the neutral recipe's, as UI SDK draws one). */
export const isChecked = (el: HTMLElement) =>
  el instanceof HTMLInputElement ? el.checked : el.getAttribute('aria-checked') === 'true';
