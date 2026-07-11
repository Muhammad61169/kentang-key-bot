const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { fetchKeys, fetchLabels } = require('../utils/gist');
const { isAdmin } = require('../utils/permission');

const PAGE_SIZE = 10;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('listkeys')
    .setDescription('Lihat daftar key di Gist')
    .addStringOption(opt =>
      opt.setName('tier')
        .setDescription('Filter berdasarkan tier')
        .setRequired(false)
        .addChoices(
          { name: 'all', value: 'all' },
          { name: 'free', value: 'free' },
          { name: 'vip', value: 'vip' }
        ))
    .addIntegerOption(opt =>
      opt.setName('page')
        .setDescription('Halaman (default 1)')
        .setRequired(false)
        .setMinValue(1)),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({ content: '❌ Kamu tidak punya izin untuk command ini.', flags: MessageFlags.Ephemeral });
    }

    const tierFilter = interaction.options.getString('tier') || 'all';
    const page = interaction.options.getInteger('page') || 1;

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const keys   = await fetchKeys();
      const labels = await fetchLabels();

      const filtered = tierFilter === 'all' ? keys : keys.filter(k => (k.tier || 'free') === tierFilter);

      if (filtered.length === 0) {
        return interaction.editReply('📭 Tidak ada key yang cocok.');
      }

      const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * PAGE_SIZE;
      const pageItems = filtered.slice(start, start + PAGE_SIZE);

      const lines = pageItems.map((k, i) => {
        const num = start + i + 1;
        const label = labels[k.hash] ? ` — ${labels[k.hash]}` : '';
        const tierTag = (k.tier || 'free') === 'vip' ? '👑 VIP' : '🆓 FREE';
        return `**${num}.** \`${k.hash.slice(0, 16)}…\` ${tierTag}${label}`;
      });

      const vipCount = keys.filter(k => (k.tier || 'free') === 'vip').length;
      const freeCount = keys.length - vipCount;

      const embed = new EmbedBuilder()
        .setColor(0x38bdf8)
        .setTitle('🔑 Daftar Key')
        .setDescription(lines.join('\n'))
        .setFooter({ text: `Halaman ${safePage}/${totalPages} · Total: ${keys.length} (VIP: ${vipCount}, FREE: ${freeCount})` })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply(`⚠️ Error: ${err.message}`);
    }
  }
};
