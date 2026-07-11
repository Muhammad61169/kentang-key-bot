const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { fetchKeys, fetchLabels, pushBoth } = require('../utils/gist');
const { isAdmin } = require('../utils/permission');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('demote')
    .setDescription('Ubah key jadi tier FREE')
    .addStringOption(opt =>
      opt.setName('hash')
        .setDescription('Hash SHA-256 key (boleh cuma awalan, min 8 karakter)')
        .setRequired(true)),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({ content: '❌ Kamu tidak punya izin untuk command ini.', flags: MessageFlags.Ephemeral });
    }

    const partial = interaction.options.getString('hash').trim().toLowerCase();
    if (partial.length < 8) {
      return interaction.reply({ content: '❌ Masukkan minimal 8 karakter hash biar gak salah pilih.', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const currentKeys   = await fetchKeys();
      const currentLabels = await fetchLabels();

      const matches = currentKeys.filter(k => k.hash.startsWith(partial));
      if (matches.length === 0) return interaction.editReply('⚠️ Tidak ada key yang cocok.');
      if (matches.length > 1) {
        const list = matches.slice(0, 10).map(m => `\`${m.hash}\``).join('\n');
        return interaction.editReply(`⚠️ Ada ${matches.length} key yang cocok, perjelas hash-nya:\n${list}`);
      }

      const target = matches[0];
      if ((target.tier || 'free') === 'free') {
        return interaction.editReply('ℹ️ Key ini sudah FREE.');
      }

      const newKeys = currentKeys.map(k => k.hash === target.hash ? { ...k, tier: 'free' } : k);
      const sig = await pushBoth(newKeys, currentLabels);

      const embed = new EmbedBuilder()
        .setColor(0x22c55e)
        .setTitle('⬇️ Key di-demote ke FREE')
        .addFields(
          { name: 'Hash', value: `\`${target.hash}\`` },
          { name: 'Label', value: currentLabels[target.hash] || '—', inline: true },
          { name: 'Sig', value: `\`${sig.slice(0, 16)}…\`` }
        )
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply(`⚠️ Error: ${err.message}`);
    }
  }
};
