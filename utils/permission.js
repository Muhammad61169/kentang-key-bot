const ADMIN_ROLE_ID = process.env.ADMIN_ROLE_ID;

/**
 * True kalau member punya role admin yang di-set di env.
 * Dipakai sebagai pengecekan tambahan di dalam handler
 * (selain default_member_permissions di command registration).
 */
function isAdmin(interaction) {
  if (!ADMIN_ROLE_ID) return false;
  if (!interaction.member || !interaction.member.roles) return false;
  return interaction.member.roles.cache.has(ADMIN_ROLE_ID);
}

module.exports = { isAdmin };
