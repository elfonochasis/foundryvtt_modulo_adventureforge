/* Modelos de datos: validan, rellenan valores por defecto y migran datos antiguos */
const f = foundry.data.fields;
const str = (initial = "") => new f.StringField({ required: true, blank: true, initial });
const num = (initial = 0, o = {}) => new f.NumberField({ required: true, nullable: false, initial, ...o });
const numN = () => new f.NumberField({ required: false, nullable: true, initial: null });
const bool = (initial = false) => new f.BooleanField({ initial });
const obj = () => new f.ObjectField({ required: false, initial: {} });
const objN = () => new f.ObjectField({ required: false, nullable: true, initial: null });
const arr = field => new f.ArrayField(field);
const schema = fields => new f.SchemaField(fields);

/* ---------------- Entradas de tiendas y contenedores ---------------- */

export const entryField = () => schema({
  id: str(),
  uuid: new f.StringField({ required: false, nullable: true, blank: true, initial: null }),
  kind: str("item"),            // item | service
  name: str(),
  img: str("icons/svg/item-bag.svg"),
  type: str(),
  price: num(0),
  qty: num(1),                  // -1 = ilimitado (tiendas)
  hidden: bool(false),
  data: objN(),
  rarity: str(""),              // common | uncommon | rare | veryRare | legendary
  orderDays: num(0),            // >0: se entrega por encargo tras N días de juego
  description: str("")
});

/* ---------------- Tienda ---------------- */

export class ShopModel extends foundry.abstract.DataModel {
  static defineSchema() {
    return {
      description: str(),
      keeper: str(),
      open: bool(true),
      priceMultiplier: num(1, { min: 0 }),
      sellRatio: num(0.5, { min: 0 }),
      acceptsSales: bool(true),
      resell: bool(true),
      barter: bool(true),
      funds: numN(),
      currency: str(),
      currencyRate: num(1, { min: 0 }),
      entries: arr(entryField()),
      haggle: schema({
        enabled: bool(true), check: str(""), dc: num(15), discount: num(10), penalty: num(10), once: bool(true), results: obj()
      }),
      restock: schema({ table: str(), count: num(5, { min: 0 }), clear: bool(false), everyDays: num(0, { min: 0 }), last: num(0) }),
      faction: str(),
      factionMods: schema({ allied: num(-20), friendly: num(-10), neutral: num(0), unfriendly: num(15), hostileRefuse: bool(true) }),
      hours: schema({ enabled: bool(false), open: num(8, { min: 0, max: 24 }), close: num(20, { min: 0, max: 24 }) }),
      tags: str(),
      region: str(),
      rumors: bool(true),
      log: arr(obj()),
      custom: obj()
    };
  }

  static migrateData(source) {
    if (source?.haggle && source.haggle.formula !== undefined && !source.haggle.check) source.haggle.check = source.haggle.formula;
    for (const e of source?.entries ?? []) e.kind ??= "item";
    return super.migrateData(source);
  }
}

/* ---------------- Contenedor ---------------- */

export class ContainerModel extends foundry.abstract.DataModel {
  static defineSchema() {
    return {
      description: str(),
      opened: bool(false),
      locked: bool(false),
      lock: schema({
        enabled: bool(false), check: str(""), dc: num(15), key: str(), tool: str(), count: num(1, { min: 1 }), progress: num(0), relock: bool(true)
      }),
      trap: schema({
        enabled: bool(false), armed: bool(true), detected: bool(false), rearm: bool(false),
        name: str(), description: str(),
        detectCheck: str(""), detectDC: num(15),
        disarmCheck: str(""), disarmDC: num(15),
        saveCheck: str(""), saveDC: num(13),
        damage: str("2d6"), halfOnSave: bool(true),
        onFailedUnlock: bool(false), onFailedDisarm: bool(true),
        pending: obj()
      }),
      entries: arr(entryField()),
      currency: num(0, { min: 0 }),
      allowDeposit: bool(true),
      hideUntilOpen: bool(true),
      imgClosed: str(),
      imgOpen: str(),
      capacity: schema({ items: num(0, { min: 0 }), weight: num(0, { min: 0 }) }),
      hiddenDC: numN(),
      mimic: schema({ enabled: bool(false), actorUuid: str() }),
      stash: bool(false),
      corpse: bool(false),
      deleteWhenEmpty: bool(false),
      custom: obj()
    };
  }

  static migrateData(source) {
    const L = source?.lock, T = source?.trap;
    if (L && L.formula !== undefined && !L.check) L.check = L.formula;
    if (T) {
      for (const k of ["detect", "disarm", "save"]) {
        if (T[`${k}Formula`] !== undefined && !T[`${k}Check`]) T[`${k}Check`] = T[`${k}Formula`];
      }
    }
    return super.migrateData(source);
  }
}

/* ---------------- Tablón de anuncios ---------------- */

export class BoardModel extends foundry.abstract.DataModel {
  static defineSchema() {
    return { description: str(), allowAccept: bool(true), custom: obj() };
  }
}

/** Datos de sistema (vacíos) para los subtipos de actor propios del módulo. */
export class ForgeActorData extends foundry.abstract.TypeDataModel {
  static defineSchema() { return {}; }
}

/* ---------------- Misión (página de diario) ---------------- */

const rewardsSchema = () => schema({
  items: arr(obj()),
  currency: num(0),
  xp: num(0),
  other: str(),
  choice: bool(false),
  reputation: arr(schema({ factionId: str(), amount: num(0) })),
  resources: arr(schema({ resourceId: str(), amount: str("1"), factionId: str() }))
});

export class QuestData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      img: str("modules/adventure-forge/assets/icons/presets/quest.svg"),
      status: str("hidden"),
      category: str(),
      location: str(),
      level: str(),
      giver: objN(),
      journal: objN(),
      description: new f.HTMLField({ required: true, blank: true }),
      gmNotes: new f.HTMLField({ required: true, blank: true }),
      objectives: arr(schema({
        id: str(), text: str(), done: bool(false), hidden: bool(false),
        current: num(0), target: num(0),
        trigger: schema({ type: str(""), value: str("") })
      })),
      rewards: rewardsSchema(),
      rewardsGiven: bool(false),
      requires: arr(new f.StringField()),
      outcomes: arr(schema({ id: str(), label: str(), description: str(), rewards: obj(), unlocks: arr(new f.StringField()) })),
      outcome: str(""),
      deadline: numN(),
      failOnDeadline: bool(true),
      assignees: arr(new f.StringField()),
      board: str(""),
      custom: obj(),
      created: num(0),
      legacyId: str("")
    };
  }
}

/** Limpia y completa datos con un modelo; si algo falla, mezcla con los valores por defecto. */
export function cleanWith(Model, source) {
  try {
    return new Model(foundry.utils.deepClone(source ?? {}), { strict: false }).toObject();
  } catch (err) {
    console.warn("Adventure Forge | datos no válidos", err);
    const defaults = new Model({}).toObject();
    return foundry.utils.mergeObject(defaults, source ?? {}, { inplace: false });
  }
}
