require("dotenv").config();

const testLevelCommand = require("./commands/testlevelup.js");
const { REST, Routes, SlashCommandBuilder,  PermissionFlagsBits, ChannelType } = require("discord.js");
const worldcup = require("./feature/worldcup");

const commands = [
  new SlashCommandBuilder() .setName("vendfinder") .setDescription("Search free community-submitted vend listings") .addStringOption(option => option .setName("item") .setDescription("Item name to find") .setRequired(true) .setMinLength(2) .setMaxLength(80) ) .addStringOption(option => option .setName("sort") .setDescription("Sort listings") .addChoices( { name: "Newest first", value: "newest" }, { name: "Oldest first", value: "oldest" }, { name: "Cheapest first", value: "cheapest" } ) ) .addBooleanOption(option => option .setName("accessible") .setDescription("Show only listings marked accessible") ),

new SlashCommandBuilder() .setName("addvend") .setDescription("Add or update your free vend listing") .addStringOption(option => option .setName("world") .setDescription("Growtopia world name") .setRequired(true) .setMaxLength(24) ) .addStringOption(option => option .setName("item") .setDescription("Item being sold") .setRequired(true) .setMinLength(2) .setMaxLength(80) ) .addIntegerOption(option => option .setName("price") .setDescription("Price in World Locks per item") .setRequired(true) .setMinValue(0) ) .addBooleanOption(option => option .setName("accessible") .setDescription("Can visitors reach the vend?") ),

new SlashCommandBuilder() .setName("removevend") .setDescription("Remove your listing (admins can remove any)") .addStringOption(option => option .setName("world") .setDescription("World name") .setRequired(true) ) .addStringOption(option => option .setName("item") .setDescription("Item name") .setRequired(true) ),
new SlashCommandBuilder()
  .setName("addbirthday")
  .setDescription("Add your birthday")
  .addIntegerOption(option =>
    option
      .setName("date")
      .setDescription("Birth date (1-31)")
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(31)
  )
  .addStringOption(option =>
    option
      .setName("month")
      .setDescription("Birth month")
      .setRequired(true)
      .addChoices(
        { name: "January", value: "01" },
        { name: "February", value: "02" },
        { name: "March", value: "03" },
        { name: "April", value: "04" },
        { name: "May", value: "05" },
        { name: "June", value: "06" },
        { name: "July", value: "07" },
        { name: "August", value: "08" },
        { name: "September", value: "09" },
        { name: "October", value: "10" },
        { name: "November", value: "11" },
        { name: "December", value: "12" }
      )
  )
  .addIntegerOption(option =>
    option
      .setName("year")
      .setDescription("Type your birth year (e.g. 2005)")
      .setRequired(true)
      .setMinValue(1900)
      .setMaxValue(new Date().getFullYear())
  ),
  
new SlashCommandBuilder()
  .setName("gacha")
  .setDescription("Open Growtopia items and test your luck")
  .addStringOption(option =>
    option
      .setName("item")
      .setDescription("Select an item to open")
      .setRequired(true)
      .addChoices(
        {
          name: "Golden Booty Chest (For luck testing only)",
          value: "gbc"
        },
        {
          name: "Super Golden Booty Chest (For luck testing only)",
          value: "sgbc"
        },
        {
          name: "Summer Surprise (For luck testing only)",
          value: "summer"
        },
        {
          name: "Super Fireworks (For luck testing only)",
          value: "fireworks"
        }
      )
  ),

  new SlashCommandBuilder()
  .setName("sendnoti")
  .setDescription("Send a direct message to a user")
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addUserOption(option =>
    option.setName("user")
      .setDescription("Select a user")
      .setRequired(true)
  )
  .addStringOption(option =>
    option.setName("message")
      .setDescription("Message to send")
      .setMaxLength(2000)
      .setRequired(true)
  ),
  new SlashCommandBuilder()
    .setName("chess")
    .setDescription("Start a two-player chess game"),
  new SlashCommandBuilder()
    .setName("playsnake")
    .setDescription("Play Growtopia Snakes and Ladders")
    .addIntegerOption(option =>
        option
            .setName("players")
            .setDescription("Number of players")
            .setRequired(true)
            .addChoices(
                { name: "2 Players", value: 2 },
                { name: "3 Players", value: 3 },
                { name: "4 Players", value: 4 }
            )
    )
    .addIntegerOption(option =>
        option
            .setName("winners")
            .setDescription("Number of winners")
            .setRequired(true)
            .addChoices(
                { name: "1 Winner", value: 1 },
                { name: "2 Winners", value: 2 },
                { name: "3 Winners", value: 3 },
                { name: "4 Winners", value: 4 }
            )
    ),
  new SlashCommandBuilder()
    .setName("translate")
    .setDescription("Translate text or a Discord message")
    .addStringOption(option =>
        option
            .setName("from")
            .setDescription("Source language, e.g. Thai or auto")
.setRequired(true)
.setAutocomplete(true)
    )
    .addStringOption(option =>
        option
            .setName("to")
            .setDescription("Target language, e.g. English")
.setRequired(true)
.setAutocomplete(true)
    )
    .addStringOption(option =>
        option
            .setName("message")
            .setDescription("Text to translate")
            .setRequired(false)
    )
    .addStringOption(option =>
        option
            .setName("messageid")
            .setDescription("Discord message ID or link")
            .setRequired(false)
    ),
  new SlashCommandBuilder()
    .setName("startopia")
    .setDescription("Begin a Growtopia Star Voyage"),
  new SlashCommandBuilder()
  .setName("harvest")
  .setDescription("Calculate Growtopia tree harvest rewards")
  .addIntegerOption(option =>
    option
      .setName("amount")
      .setDescription("Amount of trees to harvest")
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(10000000)
  )
  .addStringOption(option =>
    option
      .setName("item_name")
      .setDescription("Search for a Growtopia item")
      .setRequired(true)
      .setAutocomplete(true)
  ),
    
new SlashCommandBuilder()
  .setName("surgery")
  .setDescription("Perform a surgery")
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Member to treat")
      .setRequired(false)
  )
  .addStringOption(option =>
    option
      .setName("malady")
      .setDescription(
        "Choose a malady - first use free, then 50 XP"
      )
      .setRequired(false)
      .addChoices(
        {
          name: "Torn Punching Muscle",
          value: "Torn Punching Muscle"
        },
        {
          name: "Gem Cuts",
          value: "Gem Cuts"
        },
        {
          name: "Broken Heart",
          value: "Broken Heart"
        },
        {
          name: "Grumbleteeth",
          value: "Grumbleteeth"
        },
        {
          name: "Chicken Feet",
          value: "Chicken Feet"
        },
        {
          name: "Chaos Infection",
          value: "Chaos Infection"
        },
        {
          name: "Lupus",
          value: "Lupus"
        },
        {
          name: "Brainworms",
          value: "Brainworms"
        },
        {
          name: "Moldy Guts",
          value: "Moldy Guts"
        },
        {
          name: "Ecto-Bones",
          value: "Ecto-Bones"
        },
        {
          name: "Fatty-Liver",
          value: "Fatty-Liver"
        }
      )
  )
  .addIntegerOption(option =>
    option
      .setName("amount")
      .setDescription(
        "WLs to spend for higher rewards. Lost if surgery fails."
      )
      .setRequired(false)
      .addChoices(
        { name: "Free Surgery", value: 0 },
        { name: "5 World Locks", value: 5 },
        { name: "10 World Locks", value: 10 },
        { name: "25 World Locks", value: 25 },
        { name: "50 World Locks", value: 50 },
        { name: "100 World Locks", value: 100 }
      )
  ),

new SlashCommandBuilder()
  .setName("malady")
  .setDescription("Scan a member for a malady")
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Member to scan")
      .setRequired(true)
  ),
    new SlashCommandBuilder()
    .setName("sendpanel")
    .setDescription("Post or refresh the NoobV2 Profile Setup panel"),
  new SlashCommandBuilder()
  .setName("setplanner")
  .setDescription("Create or update your Growtopia set")

  .addStringOption(option =>
    option
      .setName("hat")
      .setDescription("Hat item")
      .setAutocomplete(true)
      .setRequired(false)
  )

  .addStringOption(option =>
    option
      .setName("hair")
      .setDescription("Hair item")
      .setAutocomplete(true)
      .setRequired(false)
  )

  .addStringOption(option =>
    option
      .setName("face")
      .setDescription("Face item")
      .setAutocomplete(true)
      .setRequired(false)
  )

  .addStringOption(option =>
    option
      .setName("shirt")
      .setDescription("Shirt or body item")
      .setAutocomplete(true)
      .setRequired(false)
  )

  .addStringOption(option =>
    option
      .setName("pants")
      .setDescription("Pants item")
      .setAutocomplete(true)
      .setRequired(false)
  )

  .addStringOption(option =>
    option
      .setName("feet")
      .setDescription("Feet item")
      .setAutocomplete(true)
      .setRequired(false)
  )

  .addStringOption(option =>
    option
      .setName("hand")
      .setDescription("Hand item")
      .setAutocomplete(true)
      .setRequired(false)
  )

  .addStringOption(option =>
    option
      .setName("wings")
      .setDescription("Wings item")
      .setAutocomplete(true)
      .setRequired(false)
  )

  .addStringOption(option =>
    option
      .setName("back")
      .setDescription("Back item")
      .setAutocomplete(true)
      .setRequired(false)
  ),

new SlashCommandBuilder()
  .setName("mystat")
  .setDescription("View your Growtopia character and backpack"),
new SlashCommandBuilder()
  .setName("senddashboard")
  .setDescription("Send the Build Your Role dashboard")
  .addChannelOption(option =>
    option
      .setName("channel")
      .setDescription("Channel to send the dashboard to")
      .setRequired(true)
  ),
  new SlashCommandBuilder()
  .setName("sendtask")
  .setDescription("Send the Cooking Task panel")
  .setDefaultMemberPermissions(
    PermissionFlagsBits.Administrator
  )
  .addChannelOption(option =>
    option
      .setName("channel")
      .setDescription(
        "Channel to send the Cooking Task panel to"
      )
      .setRequired(true)
  ),

new SlashCommandBuilder()
  .setName("shop")
  .setDescription(
    "Open the NoobV2 shop"
  ),
  new SlashCommandBuilder()
  .setName("sendhelp")
  .setDescription("Send the Help Center panel"),

new SlashCommandBuilder()
  .setName("addblist")
  .setDescription("Add user to blacklist")
  .addStringOption(o =>
    o.setName("growid")
      .setDescription("GrowID")
      .setMaxLength(50)
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("reason")
      .setDescription("Reason")
      .setMaxLength(1000)
      .setRequired(true)
  )
  .addUserOption(o =>
    o.setName("proof")
      .setDescription("Proof by")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("duration")
      .setDescription("Example: 1h, 1d, 7d or perma")
      .setRequired(false)
  )
  .addAttachmentOption(o =>
    o.setName("image1")
      .setDescription("First proof image")
      .setRequired(false)
  )
  .addAttachmentOption(o =>
    o.setName("image2")
      .setDescription("Second proof image")
      .setRequired(false)
  )
  .addAttachmentOption(o =>
    o.setName("image3")
      .setDescription("Third proof image")
      .setRequired(false)
  ),

new SlashCommandBuilder()
  .setName("editblist")
  .setDescription("Edit an approved blacklist message")
  .addStringOption(o =>
    o.setName("messageid")
      .setDescription("Blacklist message ID")
      .setRequired(true)
  ),
  new SlashCommandBuilder()
  .setName('addreaction')
  .setDescription('Add ## random emoji reactions to a message')
  .addStringOption(option =>
    option
      .setName('messageid')
      .setDescription('The ID of the message')
      .setRequired(true)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder()
  .setName("hownoob")
  .setDescription("See how noob someone is")
  .addUserOption(option =>
    option.setName("user")
      .setDescription("User to check")
      .setRequired(false)
  ),
new SlashCommandBuilder()
  .setName("inventory")
  .setDescription("Check your or another member's World Locks")
  .addUserOption(option =>
    option.setName("user")
      .setDescription("Member to check")
      .setRequired(false)
  ),

new SlashCommandBuilder()
  .setName("tellstory")
  .setDescription("Tell a story for 5 World Locks")
  .addStringOption(option =>
    option.setName("story")
      .setDescription("Choose a story")
      .setRequired(true)
      .addChoices(
        { name: "Story of Redratsu and Red Riding Hood", value: "redratsu" },
        { name: "The Noob Who Found a BGL", value: "noob_bgl" },
        { name: "The Admin and the Lost WL", value: "lost_wl" },
        { name: "The Ghost in NoobV2", value: "ghost_noobv2" },
        { name: "The Parkour King", value: "parkour_king" },
        { name: "The Fake Pro Player", value: "fake_pro" },
        { name: "The World Lock Wizard", value: "wl_wizard" },
        { name: "The Dice Cave Mystery", value: "dice_cave" },
        { name: "The Rich Noob", value: "rich_noob" },
        { name: "The Dragon of Growtopia", value: "dragon_gt" },
        { name: "The Lost GrowID", value: "lost_growid" },
        { name: "The Final Admin Test", value: "admin_test" }
      )
  ),
  new SlashCommandBuilder()
  .setName("addsticker")
  .setDescription("Submit a sticker/image for admin approval")
  .addStringOption(o =>
    o.setName("name")
      .setDescription("Sticker name")
      .setRequired(true)
  )
  .addAttachmentOption(o =>
    o.setName("file")
      .setDescription("Upload sticker/image")
      .setRequired(true)
  ),

new SlashCommandBuilder()
  .setName("addgif")
  .setDescription("Submit a GIF for admin approval")
  .addStringOption(o =>
    o.setName("name")
      .setDescription("GIF name")
      .setRequired(true)
  )
  .addAttachmentOption(o =>
    o.setName("file")
      .setDescription("Upload GIF")
      .setRequired(true)
  ),

new SlashCommandBuilder()
  .setName("sendsticker")
  .setDescription("Send a saved sticker")
  .addStringOption(o =>
    o.setName("name")
      .setDescription("Sticker name")
      .setRequired(true)
      .setAutocomplete(true)
  ),

  new SlashCommandBuilder()
.setName("coinflip")
.setDescription("Bet your WL on a coin flip.")
.addIntegerOption(o =>
    o.setName("bet")
    .setDescription("Amount of WL to bet")
    .setRequired(true)
)
.addStringOption(o =>
    o.setName("side")
    .setDescription("Heads or Tails")
    .setRequired(true)
    .addChoices(
        { name: "Heads", value: "heads" },
        { name: "Tails", value: "tails" }
    )
),
new SlashCommandBuilder()
  .setName("daily")
  .setDescription("Claim 10-50 WL once every 24 hours"),

new SlashCommandBuilder()
  .setName("work")
  .setDescription("Work and earn 5-20 WL every hour"),

new SlashCommandBuilder()
  .setName("beg")
  .setDescription("Beg for a small chance to get WL"),

new SlashCommandBuilder()
  .setName("crime")
  .setDescription("Commit a risky crime for WL"),

new SlashCommandBuilder()
  .setName("rob")
  .setDescription("Try to rob another user")
  .addUserOption(o =>
    o.setName("user")
      .setDescription("User to rob")
      .setRequired(true)
  ),

new SlashCommandBuilder()     
  .setName("pay")
  .setDescription("Pay WL to another user")
  .addUserOption(o =>
    o.setName("user")
      .setDescription("User to pay")
      .setRequired(true)
  )
  .addIntegerOption(o =>
    o.setName("amount")
      .setDescription("Amount of WL")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("whatsmydare")
  .setDescription("Get a random dare that will not repeat in 1 day"),
new SlashCommandBuilder()
  .setName("leaderboard")
  .setDescription("View NoobV2 leaderboards")
  .addStringOption(option =>
    option
      .setName("category")
      .setDescription("Choose leaderboard category")
      .setRequired(false)
      .addChoices(
        { name: "Level", value: "level" },
        { name: "Surgery", value: "surgery" },
        { name: "Startopia", value: "startopia" },
        { name: "Crime", value: "crime" }
      )
  ),
  new SlashCommandBuilder()
  .setName("sendupdates")
  .setDescription("Send the latest bot update log")
  .addChannelOption(option =>
    option.setName("channel")
      .setDescription("Where to send the update log")
      .setRequired(true)
  ),
  new SlashCommandBuilder()
  .setName("report")
  .setDescription("Report a player (Beta)")
  .addStringOption(o =>
    o.setName("growid")
      .setDescription("GrowID")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("reason")
      .setDescription("Reason")
      .setRequired(true)
  )
  .addAttachmentOption(o =>
    o.setName("proof")
      .setDescription("Upload proof (optional)")
      .setRequired(false)
  ),
  new SlashCommandBuilder()
  .setName("announcement")
  .setDescription("Send an announcement")
  .addStringOption(option =>
    option.setName("title")
      .setDescription("Announcement title")
      .setRequired(true)
  )
  .addStringOption(option =>
    option.setName("message")
      .setDescription("Announcement message")
      .setRequired(true)
  )
  .addBooleanOption(option =>
    option.setName("embed")
      .setDescription("Send as embed?")
      .setRequired(true)
  )
  .addChannelOption(option =>
    option.setName("channel")
      .setDescription("Channel to send the announcement to")
      .setRequired(true)
  )
  .addStringOption(option =>
    option.setName("thumbnail")
      .setDescription("Thumbnail image URL (optional)")
      .setRequired(false)
  )
  .addStringOption(option =>
    option.setName("footer")
      .setDescription("Footer text (optional)")
      .setRequired(false)
  ),
  new SlashCommandBuilder()
  .setName("howgay")
  .setDescription("See how gay someone is")
  .addUserOption(option =>
    option.setName("user")
      .setDescription("User to check")
      .setRequired(false)
  ),

new SlashCommandBuilder()
  .setName("howpro")
  .setDescription("See how pro someone is")
  .addUserOption(option =>
    option.setName("user")
      .setDescription("User to check")
      .setRequired(false)
  ),
  new SlashCommandBuilder()
  .setName("fortuneteller")
  .setDescription("Get a random fortune prediction"),
new SlashCommandBuilder()
  .setName("profile")
  .setDescription("View a member's profile")
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Select a member")
      .setRequired(false)
  ),
  new SlashCommandBuilder()
  .setName("wordban")
  .setDescription("Ban a word")
  .addStringOption(option =>
    option.setName("word")
      .setDescription("Word to blacklist")
      .setRequired(true)
  ),
  new SlashCommandBuilder()
  .setName("sendroleselector")
  .setDescription("Send the role selector panel")
  .addChannelOption(option =>
    option.setName("channel")
      .setDescription("Channel to send the role selector panel")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("roledisplay")
  .setDescription("Display all members in a role by nickname")
  .addRoleOption(option =>
    option
      .setName("role")
      .setDescription("Choose the role")
      .setRequired(true)
  ),
  new SlashCommandBuilder()
  .setName("price")
  .setDescription("Check the current Growtopia item price")
  .addStringOption(option =>
    option
      .setName("item")
      .setDescription("Item name, example: Golden Angel Wings")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("addqueue")
  .setDescription("Add a song to the music queue")
  .addStringOption(option =>
    option
      .setName("query")
      .setDescription("YouTube link or song name")
      .setRequired(true)
  ),

new SlashCommandBuilder()
  .setName("sendlyrics")
  .setDescription("Send lyrics from your favourite artists")
  .addStringOption(option =>
    option
      .setName("select")
      .setDescription("Search for a song")
      .setRequired(true)
      .setAutocomplete(true)
  ),
new SlashCommandBuilder()
  .setName("viewpoll")
  .setDescription("Privately view who voted for each poll option")
  .addStringOption(option =>
    option
      .setName("messageid")
      .setDescription("Message ID of the poll")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("stop")
  .setDescription("Stop music and clear the queue"),
new SlashCommandBuilder()
  .setName("spk")
  .setDescription("Send a message or command result as a user")
  .addUserOption(option =>
    option.setName("user")
      .setDescription("User to show")
      .setRequired(false)
  )
  .addStringOption(option =>
    option.setName("message")
      .setDescription("Message to send")
      .setRequired(false)
  )
  .addStringOption(option =>
    option.setName("command")
      .setDescription("Command to activate")
      .setRequired(false)
      .addChoices(
        { name: "/howgay", value: "howgay" },
        { name: "/howpro", value: "howpro" },
        { name: "/whosmypartner", value: "whosmypartner" },
        { name: "/fortuneteller", value: "fortuneteller" }
      )
  )
  .addAttachmentOption(option =>
    option.setName("file")
      .setDescription("Attach file/image optional")
      .setRequired(false)
  )
  .addChannelOption(option =>
    option.setName("channel")
      .setDescription("Channel to send the message")
      .setRequired(false)
  )
  .addStringOption(option =>
    option.setName("nickname")
      .setDescription("Custom webhook nickname")
      .setRequired(false)
  )
  .addAttachmentOption(option =>
    option.setName("avatar")
      .setDescription("Custom webhook profile picture")
      .setRequired(false)
  ),
  
new SlashCommandBuilder()
  .setName("ticketpanel")
  .setDescription("Send ticket panel")
  .addChannelOption(option =>
    option.setName("channel")
      .setDescription("Where to send the ticket panel")
      .setRequired(true)
  ),
  new SlashCommandBuilder()
  .setName("settings")
  .setDescription("Open server settings panel"),

new SlashCommandBuilder()
  .setName("wordbanlist")
  .setDescription("View blacklisted words"),
  new SlashCommandBuilder()
  .setName("blist")
  .setDescription("View all approved blacklisted GrowIDs"),
  new SlashCommandBuilder()
  .setName("editwordban")
  .setDescription("Remove a word from blacklist")
  .addStringOption(option =>
    option.setName("word")
      .setDescription("Word to remove")
      .setRequired(true)
  ),


  new SlashCommandBuilder()
  .setName("randommessage")
  .setDescription("Generate a random message."),

new SlashCommandBuilder()
  .setName("wouldyourather")
  .setDescription("Play Would You Rather"),
new SlashCommandBuilder()
  .setName("quote")
  .setDescription("Get a random quote")
  .addStringOption(option =>
    option.setName("category")
      .setDescription("Choose a quote category")
      .setRequired(true)
      .addChoices(
        { name: "Motivational", value: "motivational" },
        { name: "Romantic", value: "romantic" },
        { name: "Funny", value: "funny" },
        { name: "Sad", value: "sad" },
        { name: "Wisdom", value: "wisdom" }
      )
  ),
  new SlashCommandBuilder()
  .setName("warn1")
  .setDescription("Warn 1 a user")
  .addUserOption(o =>
    o.setName("user")
      .setDescription("User to warn")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("reason")
      .setDescription("Reason")
      .setRequired(true)
  ),

new SlashCommandBuilder()
  .setName("warn2")
  .setDescription("Warn 2 a user")
  .addUserOption(o =>
    o.setName("user")
      .setDescription("User to warn")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("reason")
      .setDescription("Reason")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("whosmypartner")
  .setDescription("Find your future partner"),
new SlashCommandBuilder()
  .setName("warn3")
  .setDescription("Warn 3 a user and ban")
  .addUserOption(o =>
    o.setName("user")
      .setDescription("User to warn")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("reason")
      .setDescription("Reason")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("customticket")
  .setDescription("Create a custom ticket dropdown option")
  .addStringOption(option =>
    option.setName("label")
      .setDescription("Dropdown name, example: Submit My Set")
      .setRequired(true)
  )
  .addStringOption(option =>
    option.setName("description")
      .setDescription("Dropdown description")
      .setRequired(true)
  )
  .addStringOption(option =>
    option.setName("questions")
      .setDescription("Questions separated by | example: Set name?|Item name?|Upload image")
      .setRequired(true)
  )
  .addStringOption(option =>
    option.setName("duration")
      .setDescription("How long before it expires, example: 4d, 12h, 30m")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("ticketmod")
  .setDescription("Send ticket moderation panel"),
  new SlashCommandBuilder()
    .setName("editbday")
    .setDescription("Edit your birthday")
    .addIntegerOption(o =>
      o.setName("day").setDescription("Day").setRequired(true)
    )
    .addIntegerOption(o =>
      o.setName("month").setDescription("Month").setRequired(true)
    )
    .addIntegerOption(o =>
      o.setName("year").setDescription("Year").setRequired(true)
    ),
new SlashCommandBuilder()
  .setName("removecustomticket")
  .setDescription("Remove a custom ticket dropdown option")
  .addStringOption(option =>
    option.setName("label")
      .setDescription("Custom ticket label to remove")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("howstraight")
  .setDescription("Check how straight someone is")
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Choose a user")
      .setRequired(false)
  ),
new SlashCommandBuilder()
  .setName("refreshticketpanel")
  .setDescription("Apply updates to the current ticket panel"),
new SlashCommandBuilder()
  .setName("bdaylist")
  .setDescription("Show birthday list")
  .addStringOption(option =>
    option
      .setName("month")
      .setDescription("Choose a month to display")
      .setRequired(true)
      .addChoices(
        { name: "Show All", value: "all" },
        { name: "January", value: "01" },
        { name: "February", value: "02" },
        { name: "March", value: "03" },
        { name: "April", value: "04" },
        { name: "May", value: "05" },
        { name: "June", value: "06" },
        { name: "July", value: "07" },
        { name: "August", value: "08" },
        { name: "September", value: "09" },
        { name: "October", value: "10" },
        { name: "November", value: "11" },
        { name: "December", value: "12" }
      )
  ),
  new SlashCommandBuilder()
    .setName("checkbirthday")
    .setDescription("Check a user's birthday")
    .addUserOption(option =>
        option
            .setName("user")
            .setDescription("User to check")
            .setRequired(true)
    ),
  new SlashCommandBuilder()
  .setName("sendinfo")
  .setDescription("Send the server info panel")
  .addChannelOption(option =>
    option.setName("channel")
      .setDescription("Channel to send the info panel")
      .setRequired(true)
  ),
  new SlashCommandBuilder()
    .setName("renderworld")
    .setDescription("Render a Growtopia world")
    .addStringOption(option =>
        option
            .setName("world")
            .setDescription("World name")
            .setRequired(true)
    ),
    new SlashCommandBuilder()
  .setName("salesman")
  .setDescription("Exchange your stuffs for World Locks"),
new SlashCommandBuilder()
  .setName("trade")
  .setDescription("Trade items with another user")
  .addUserOption(option =>
    option.setName("user")
      .setDescription("User to trade with")
      .setRequired(true)
  )
  .addStringOption(option =>
    option.setName("give")
      .setDescription("Example: 25 wiggly, 5 gar, 1 whale")
      .setRequired(true)
  )
  .addStringOption(option =>
    option.setName("receive")
      .setDescription("Example: 10 wl, 1 alpha shark")
      .setRequired(true)
  ),
  new SlashCommandBuilder()
  .setName("deletecategory")
  .setDescription("Delete a category and all channels inside it")
  .setDefaultMemberPermissions(
    PermissionFlagsBits.Administrator
  )
  .addChannelOption(option =>
    option
      .setName("category")
      .setDescription("Select the category to delete")
      .addChannelTypes(ChannelType.GuildCategory)
      .setRequired(true)
  )
  .addStringOption(option =>
    option
      .setName("confirm")
      .setDescription('Type DELETE to confirm')
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("fish")
  .setDescription("Go fishing with your fishing rod"),
  new SlashCommandBuilder()
  .setName("call")
  .setDescription("Use the old Growtopia telephone"),
  new SlashCommandBuilder()
  .setName("addguild")
  .setDescription("Add or update a guild member")
  .addStringOption(option =>
    option.setName("growid")
      .setDescription("GrowID / in-game name")
      .setRequired(true)
  )
  .addStringOption(option =>
    option.setName("role")
      .setDescription("Guild role")
      .setRequired(true)
      .addChoices(
        { name: "Guild Leader", value: "GL" },
        { name: "Guild Co-Leader", value: "GC" },
        { name: "Guild Elder", value: "GE" },
        { name: "Member", value: "MEMBER" }
      )
  )
  .addUserOption(option =>
    option.setName("discord")
      .setDescription("Discord user, optional")
      .setRequired(false)
  ),
  new SlashCommandBuilder()
  .setName("guildlist")
  .setDescription("View all guild members"),
  new SlashCommandBuilder()
  .setName("unblist")
  .setDescription("Submit a GrowID to be unblacklisted")
  .addStringOption(o =>
    o.setName("growid")
      .setDescription("GrowID")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("blacklist_reason")
      .setDescription("Reason they were originally blacklisted")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("unblacklist_reason")
      .setDescription("Reason they should be unblacklisted")
      .setRequired(true)
  ),
  
new SlashCommandBuilder()
  .setName("createpoll")
  .setDescription("Create a timed public or hidden poll")
  .addBooleanOption(o =>
    o.setName("visible")
      .setDescription("True = show votes, False = hide votes")
      .setRequired(true)
  )
  .addStringOption(o =>
    o.setName("question")
      .setDescription("The poll question")
      .setRequired(true)
      .setMaxLength(250)
  )
  .addStringOption(o =>
    o.setName("options")
      .setDescription("Separate choices with | (2-25 choices)")
      .setRequired(true)
      .setMaxLength(1900)
  )
  .addStringOption(o =>
    o.setName("duration")
      .setDescription("Example: 30m, 5h, 1d, 7d")
      .setRequired(true)
  ),
new SlashCommandBuilder()
  .setName("testlevel")
  .setDescription("Verify a member's imported Arcane level")
  .setDefaultMemberPermissions(
    PermissionFlagsBits.Administrator
  )
  .addUserOption(option =>
    option
      .setName("user")
      .setDescription("Select a member to test")
      .setRequired(true)
  ),

testLevelCommand.data,
worldcup.data
].map(c => c.toJSON());

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {

  try {

    console.log("🔄 Registering commands...");

    await rest.put(
      Routes.applicationGuildCommands(
        process.env.CLIENT_ID,
        process.env.GUILD_ID
      ),
      { body: commands }
    );

    console.log("✅ Commands registered");

  } catch (err) {
    console.error(err);
  }

})();
