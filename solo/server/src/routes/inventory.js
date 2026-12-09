
import { Router } from "express";
import { Inventory } from "../models.js";
import { levelOf } from "../services/game.js";

const r = Router();

// ==========================================
// INVENTORY CATALOG
// ==========================================

const ITEMS = [
  {
    id: "starter-outfit",
    name: "Hunter Outfit",
    type: "outfit",
    rarity: "common",
    requiredLevel: 1,
    icon: "👕",
    description: "Basic hunter outfit",
  },
  {
    id: "shadow-armor",
    name: "Shadow Armor",
    type: "armor",
    rarity: "epic",
    requiredLevel: 5,
    icon: "🛡️",
    description: "Advanced shadow armor",
  },
  {
    id: "shadow-sword",
    name: "Shadow Sword",
    type: "weapon",
    rarity: "rare",
    requiredLevel: 3,
    icon: "⚔️",
    description: "Hunter's shadow weapon",
  },
  {
    id: "hunter-boots",
    name: "Hunter Boots",
    type: "accessory",
    rarity: "common",
    requiredLevel: 2,
    icon: "🥾",
    description: "Basic hunter boots",
  },
  {
    id: "royal-crown",
    name: "Royal Crown",
    type: "accessory",
    rarity: "legendary",
    requiredLevel: 15,
    icon: "👑",
    description: "Monarch's crown",
  },
];

// ==========================================
// GET OR CREATE INVENTORY
// ==========================================

async function getInventory(userId) {
  return Inventory.findOneAndUpdate(
    { userId },
    {
      $setOnInsert: {
        userId,
        ownedItems: [{ itemId: "starter-outfit" }],
        equipped: {
          outfit: "starter-outfit",
          armor: null,
          weapon: null,
          accessory: null,
        },
      },
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    }
  );
}

// ==========================================
// GET INVENTORY
// ==========================================

r.get("/", async (req, res) => {
  const inventory = await getInventory(req.user._id);

  const ownedIds = inventory.ownedItems.map(
    (item) => item.itemId
  );

  const items = ITEMS.map((item) => ({
    ...item,
    unlocked: ownedIds.includes(item.id),
    equipped: Object.values(inventory.equipped).includes(item.id),
  }));

  res.json({
    success: true,
    items,
    equipped: inventory.equipped,
  });
});

// ==========================================
// GET CATALOG
// ==========================================

r.get("/catalog", (req, res) => {
  res.json({
    success: true,
    items: ITEMS,
  });
});

// ==========================================
// UNLOCK ITEM
// ==========================================

r.post("/unlock/:itemId", async (req, res) => {
  const item = ITEMS.find(
    (i) => i.id === req.params.itemId
  );

  if (!item) {
    return res.status(404).json({
      success: false,
      error: "Item not found",
    });
  }

  const level = levelOf(req.user.xp).level;

  if (level < item.requiredLevel) {
    return res.status(403).json({
      success: false,
      error: `Reach level ${item.requiredLevel} to unlock this item`,
    });
  }

  const inventory = await getInventory(req.user._id);

  if (
    inventory.ownedItems.some(
      (owned) => owned.itemId === item.id
    )
  ) {
    return res.status(409).json({
      success: false,
      error: "Item already unlocked",
    });
  }

  inventory.ownedItems.push({
    itemId: item.id,
  });

  await inventory.save();

  res.json({
    success: true,
    message: `${item.name} unlocked successfully`,
    inventory,
  });
});

// ==========================================
// EQUIP ITEM
// ==========================================

r.post("/equip/:itemId", async (req, res) => {
  const item = ITEMS.find(
    (i) => i.id === req.params.itemId
  );

  if (!item) {
    return res.status(404).json({
      success: false,
      error: "Item not found",
    });
  }

  const inventory = await getInventory(req.user._id);

  const isOwned = inventory.ownedItems.some(
    (owned) => owned.itemId === item.id
  );

  if (!isOwned) {
    return res.status(403).json({
      success: false,
      error: "Unlock item before equipping",
    });
  }

  inventory.equipped[item.type] = item.id;

  await inventory.save();

  res.json({
    success: true,
    message: `${item.name} equipped`,
    equipped: inventory.equipped,
  });
});

// ==========================================
// UNEQUIP ITEM
// ==========================================

r.post("/unequip/:type", async (req, res) => {
  const allowed = [
    "outfit",
    "armor",
    "weapon",
    "accessory",
  ];

  if (!allowed.includes(req.params.type)) {
    return res.status(400).json({
      success: false,
      error: "Invalid equipment type",
    });
  }

  const inventory = await getInventory(req.user._id);

  inventory.equipped[req.params.type] = null;

  await inventory.save();

  res.json({
    success: true,
    equipped: inventory.equipped,
  });
});

export default r;
