const { EmbedBuilder } = require("discord.js");
const { randomInt } = require("node:crypto");

const TIERS = [
  {
    name: "Unlucky",
    weight: 2000,
    count: 30,
    color: 0xED4245,
    emoji: "💀",
    cars: [
      "No car",
      "Broken bicycle",
      "2001 Toyota Corolla",
      "Rusty Honda Civic",
      "Public transport",
      "Broken Nissan Altima"
    ],
    houses: [
      "Parents' basement",
      "Shared bedroom",
      "Tiny rented room",
      "Old apartment",
      "Friend's sofa"
    ],
    jobs: [
      ["Unemployed", 0],
      ["Part-time cashier", 650],
      ["Delivery rider", 900],
      ["Failed streamer", 50],
      ["Street performer", 300],
      ["Professional Discord moderator", 0]
    ],
    netWorth: [-25000, -10000, -500, 100, 500],
    messages: [
      "Life is currently on hard mode.",
      "Your bank account needs a miracle.",
      "The universe owes you an apology.",
      "At least your Discord account survived.",
      "Your financial comeback is still loading."
    ]
  },
  {
    name: "Common",
    weight: 4000,
    count: 60,
    color: 0x95A5A6,
    emoji: "⚪",
    cars: [
      "Toyota Corolla",
      "Honda Civic",
      "Mazda 3",
      "Suzuki Swift",
      "Toyota Yaris",
      "Hyundai i30",
      "Honda Jazz",
      "Nissan Sentra",
      "Used Volkswagen Golf",
      "Kia Rio"
    ],
    houses: [
      "Studio apartment",
      "Rented apartment",
      "Small suburban house",
      "Shared apartment",
      "One-bedroom condo",
      "Small countryside house"
    ],
    jobs: [
      ["Retail worker", 1800],
      ["Office assistant", 2300],
      ["Barista", 1900],
      ["Warehouse worker", 2500],
      ["Receptionist", 2200],
      ["Delivery driver", 2400],
      ["Customer service agent", 2600],
      ["Junior designer", 2800],
      ["Restaurant worker", 2100],
      ["Freelancer", 2700]
    ],
    netWorth: [5000, 12000, 25000, 40000, 60000],
    messages: [
      "A peaceful and ordinary life awaits.",
      "Not rich, but the bills are paid.",
      "You work five days and enjoy two.",
      "Your life is surprisingly stable.",
      "Nothing fancy, but you're doing fine."
    ]
  },
  {
    name: "Uncommon",
    weight: 2500,
    count: 30,
    color: 0x57F287,
    emoji: "🟢",
    cars: [
      "Toyota Camry",
      "Honda Accord",
      "Mazda CX-5",
      "Tesla Model 3",
      "BMW 320i",
      "Ford Ranger"
    ],
    houses: [
      "Two-bedroom condominium",
      "Modern apartment",
      "Suburban family house",
      "Small townhouse",
      "Renovated countryside home"
    ],
    jobs: [
      ["Accountant", 4200],
      ["Teacher", 3800],
      ["Electrician", 4800],
      ["Graphic designer", 4100],
      ["IT technician", 4500],
      ["Mechanic", 4600],
      ["Registered nurse", 5200],
      ["Small business owner", 5500]
    ],
    netWorth: [
      80000, 120000, 180000,
      250000, 320000
    ],
    messages: [
      "Your hard work is finally paying off.",
      "A comfortable future awaits you.",
      "You can afford holidays now.",
      "Your savings account is looking healthy.",
      "Life is getting better every year."
    ]
  },
  {
    name: "Rare",
    weight: 1000,
    count: 15,
    color: 0x3498DB,
    emoji: "💎",
    cars: [
      "BMW M340i",
      "Mercedes-Benz C300",
      "Audi S5",
      "Toyota Supra MK5",
      "Ford Mustang GT"
    ],
    houses: [
      "Modern townhouse",
      "Luxury condominium",
      "Large suburban house"
    ],
    jobs: [
      ["Software engineer", 8500],
      ["Business analyst", 7200],
      ["Commercial pilot", 11000],
      ["Senior architect", 8000],
      ["Corporate manager", 9500],
      ["Successful game developer", 10000]
    ],
    netWorth: [
      400000, 550000, 700000,
      850000, 1000000
    ],
    messages: [
      "Your career is thriving.",
      "You've unlocked the comfortable life.",
      "Your childhood dreams are becoming real.",
      "Your car payments are terrifying.",
      "Success looks good on you."
    ]
  },
  {
    name: "Epic",
    weight: 450,
    count: 10,
    color: 0x9B59B6,
    emoji: "🔮",
    cars: [
      "Porsche 911 GT3",
      "Audi R8",
      "Nissan GT-R R35",
      "BMW M8 Competition",
      "Mercedes-AMG GT"
    ],
    houses: [
      "Luxury penthouse",
      "Private modern villa"
    ],
    jobs: [
      ["Specialist surgeon", 28000],
      ["Technology entrepreneur", 45000],
      ["Investment banker", 32000],
      ["Airline captain", 22000],
      ["Game studio founder", 50000]
    ],
    netWorth: [
      2000000, 3500000, 5000000,
      8000000, 12000000
    ],
    messages: [
      "You've officially made it.",
      "Your life looks like a luxury advertisement.",
      "Your garage costs more than most houses.",
      "Financial freedom unlocked.",
      "You became the rich friend."
    ]
  },
  {
    name: "Perfect",
    weight: 50,
    count: 5,
    color: 0xFFD700,
    emoji: "👑",
    cars: [
      "Bugatti Chiron",
      "Koenigsegg Jesko",
      "Rolls-Royce Phantom",
      "Lamborghini Revuelto",
      "Ferrari SF90 Stradale"
    ],
    houses: [
      "Private island mansion"
    ],
    jobs: [
      ["Global technology CEO", 5000000],
      ["Billionaire entrepreneur", 8000000],
      ["International business mogul", 3500000],
      ["Gaming empire founder", 2000000],
      ["Global investment tycoon", 6000000]
    ],
    netWorth: [
      1000000000,
      2500000000,
      5000000000,
      8000000000,
      12000000000
    ],
    messages: [
      "You won the lottery of life.",
      "Money is no longer a concern.",
      "You've unlocked the secret ending.",
      "Your future is one in two hundred.",
      "You are living the ultimate dream."
    ]
  }
];

// ==========================================
// GENERATE EXACTLY 150 UNIQUE COMBINATIONS
// ==========================================

const FUTURES = TIERS.map(tier => {
  const combinations = Array.from(
    { length: tier.count },
    (_, i) => {
      const carIndex = i % tier.cars.length;

      const houseIndex =
        Math.floor(i / tier.cars.length) %
        tier.houses.length;

      const job =
        tier.jobs[
          (i * 7 + houseIndex) %
          tier.jobs.length
        ];

      return {
        car: tier.cars[carIndex],
        house: tier.houses[houseIndex],
        job: job[0],
        income: job[1],
        netWorth:
          tier.netWorth[i % tier.netWorth.length],
        message:
          tier.messages[i % tier.messages.length]
      };
    }
  );

  return {
    ...tier,
    combinations
  };
});

function rollTier() {
  let roll = randomInt(10000);

  for (const tier of FUTURES) {
    if (roll < tier.weight) {
      return tier;
    }

    roll -= tier.weight;
  }

  return FUTURES[0];
}

function formatMoney(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(amount);
}

// ==========================================
// /MYFUTURE COMMAND
// ==========================================

async function execute(interaction) {
  const tier = rollTier();

  const future =
    tier.combinations[
      randomInt(tier.combinations.length)
    ];

  const user = interaction.user;

  const embed = new EmbedBuilder()
    .setColor(tier.color)
    .setAuthor({
      name: `${user.username}'s Future`,
      iconURL: user.displayAvatarURL()
    })
    .setTitle("🔮 Your Life in 2040")
    .setThumbnail(
      user.displayAvatarURL({ size: 256 })
    )
    .setDescription(
      "The universe has decided your future..."
    )
    .addFields(
      {
        name: "🚘 Vehicle",
        value: future.car,
        inline: true
      },
      {
        name: "🏠 House",
        value: future.house,
        inline: true
      },
      {
        name: "💼 Occupation",
        value: future.job,
        inline: true
      },
      {
        name: "💵 Monthly Income",
        value: formatMoney(future.income),
        inline: true
      },
      {
        name: "💰 Net Worth",
        value: formatMoney(future.netWorth),
        inline: true
      },
      {
        name: "🍀 Rarity",
        value:
          `${tier.emoji} **${tier.name}**\n` +
          `${tier.weight / 100}% chance`,
        inline: true
      },
      {
        name: "📜 Your Destiny",
        value: `*${future.message}*`,
        inline: false
      }
    )
    .setFooter({
      text: "150 possible futures • For entertainment only"
    })
    .setTimestamp();

  if (tier.name === "Perfect") {
    embed.setTitle(
      "👑 PERFECT FUTURE UNLOCKED!"
    );
  }

  return interaction.reply({
    embeds: [embed]
  });
}

module.exports = {
  execute
};
