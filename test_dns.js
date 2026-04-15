const dns = require('dns');
dns.lookup('discord.com', (err, address, family) => {
  console.log('address: %j family: IPv%s', address, family);
  if (err) console.error(err);
});
