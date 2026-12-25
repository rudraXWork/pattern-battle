// Integration tests capture outgoing mail instead of contacting an email provider.
export function mailbox() {
  const codes = new Map();
  return {
    deliver: async (email, purpose, otp) => { codes.set(email, otp); },
    async registration(call, input) {
      await call('/auth/code', null, 'POST', { email: input.email, purpose: 'signup' }, 204);
      return { ...input, code: codes.get(input.email.toLowerCase()) };
    },
  };
}
