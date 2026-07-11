const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { fetchKeys, fetchLabels, pushBoth } = require('../utils/gist');
const { isAdmin } = require('../utils/permission');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('delkey')
    .setDescription('Hapus key dari Gist')
    .addStringOption(opt =>
      opt.setName('hash')
        .setDescription('Hash SHA-256 key yang mau dihapus (boleh cuma awalan, min 8 karakter)')
        .setRequired(true)),

  async execute(interaction) {
    if (!isAdmin(interaction)) {
      return interaction.reply({ content: '❌ Kamu tidak punya izin untuk command ini.', flags: MessageFlags.Ephemeral });
    }

    const partial = interaction.options.getString('hash').trim().toLowerCase();

    if (partial.length < 8) {
      return interaction.reply({ content: '❌ Masukkan minimal 8 karakter hash biar gak salah hapus.', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const currentKeys   = await fetchKeys();
      const currentLabels = await fetchLabels();

      const matches = currentKeys.filter(k => k.hash.startsWith(partial));

      if (matches.length === 0) {
        return interaction.editReply('⚠️ Tidak ada key yang cocok dengan hash tersebut.');
      }
      if (matches.length > 1) {
        const list = matches.slice(0, 10).map(m => `\`${m.hash}\``).join('\n');
        return interaction.editReply(`⚠️ Ada ${matches.length} key yang cocok, perjelas hash-nya:\n${list}`);
      }

      const target = matches[0];
      const newKeys = currentKeys.filter(k => k.hash !== target.hash);
      const newLabels = { ...currentLabels };
      const removedLabel = newLabels[target.hash];
      delete newLabels[target.hash];

      const sig = await pushBoth(newKeys, newLabels);

      const embed = new EmbedBuilder()
        .setColor(0xf43f5e)
        .setTitle('🗑️ Key dihapus')
        .addFields(
          { name: 'Hash', value: `\`${target.hash}\`` },
          { name: 'Tier', value: (target.tier || 'free').toUpperCase(), inline: true },
          { name: 'Label', value: removedLabel || '—', inline: true },
          { name: 'Sisa key', value: String(newKeys.length), inline: true },
          { name: 'Sig', value: `\`${sig.slice(0, 16)}…\`` }
        )
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply(`⚠️ Error: ${err.message}`);
    }
  }
};
