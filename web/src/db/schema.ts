// The tables, as the Rails app created them (see ../db/schema.rb).
import {
  bigint,
  bigserial,
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

// Rails stores timestamps in UTC, in columns without a time zone.
const timestamps = {
  createdAt: timestamp("created_at", { precision: 6 }).notNull(),
  updatedAt: timestamp("updated_at", { precision: 6 }).notNull(),
};

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email").notNull().default(""),
  encryptedPassword: varchar("encrypted_password").notNull().default(""),
  resetPasswordToken: varchar("reset_password_token"),
  resetPasswordSentAt: timestamp("reset_password_sent_at"),
  rememberCreatedAt: timestamp("remember_created_at"),
  signInCount: integer("sign_in_count").notNull().default(0),
  currentSignInAt: timestamp("current_sign_in_at"),
  lastSignInAt: timestamp("last_sign_in_at"),
  currentSignInIp: varchar("current_sign_in_ip"),
  lastSignInIp: varchar("last_sign_in_ip"),
  ...timestamps,
  name: varchar("name", { length: 128 }),
  admin: boolean("admin").notNull().default(false),
  newsEmail: boolean("news_email").notNull().default(true),
  /** index into MODERATIONS */
  moderation: integer("moderation").notNull().default(0),
});

export const MODERATIONS = ["unknown", "hermit", "owner", "collaborative"] as const;
export type Moderation = (typeof MODERATIONS)[number];

export const choreographers = pgTable("choreographers", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull().default(""),
  ...timestamps,
  /** see CHOREOGRAPHER_PUBLISH */
  publish: integer("publish"),
  website: varchar("website"),
});

export const CHOREOGRAPHER_PUBLISH = {
  never: 0,
  sometimes: 5,
  deceased_and_unknown: 9,
  always: 10,
} as const;
export type ChoreographerPublish = keyof typeof CHOREOGRAPHER_PUBLISH;

/** The choreographer that orphaned dances are attributed to. */
export const UNKNOWN_CHOREOGRAPHER_ID = 1;

export const dances = pgTable("dances", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  title: varchar("title").notNull().default(""),
  choreographerId: integer("choreographer_id"),
  startType: varchar("start_type").notNull().default(""),
  notes: text("notes").notNull().default(""),
  ...timestamps,
  figuresJson: text("figures_json").notNull().default("[]"),
  preamble: text("preamble").notNull().default(""),
  hook: text("hook").notNull().default(""),
  /** index into DANCE_PUBLISH */
  publish: integer("publish").notNull().default(2),
});

/** off: private. sketchbook: findable by link and in search. all: everywhere. */
export const DANCE_PUBLISH = ["off", "sketchbook", "all"] as const;
export type DancePublish = (typeof DANCE_PUBLISH)[number];

export const programs = pgTable("programs", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 100 }).notNull(),
  userId: integer("user_id").notNull(),
  ...timestamps,
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  index: integer("index").notNull(),
  programId: integer("program_id").notNull(),
  danceId: integer("dance_id"),
  text: text("text"),
  ...timestamps,
});

export const idioms = pgTable("idioms", {
  id: serial("id").primaryKey(),
  /** "Idiom::Move" or "Idiom::Dancer": Rails single-table inheritance */
  type: varchar("type").notNull(),
  term: varchar("term").notNull(),
  substitution: varchar("substitution").notNull(),
  userId: integer("user_id").notNull(),
  ...timestamps,
});

export const IDIOM_MOVE = "Idiom::Move";
export const IDIOM_DANCER = "Idiom::Dancer";

export const tags = pgTable("tags", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: varchar("name").notNull(),
  glyphicon: varchar("glyphicon").notNull().default("glyphicon-tag"),
  bootstrapColor: varchar("bootstrap_color"),
  onVerb: varchar("on_verb"),
  onVerb3rdPersonSingular: varchar("on_verb_3rd_person_singular"),
  onPhrase: varchar("on_phrase"),
  offSentence: varchar("off_sentence"),
  ...timestamps,
});

/** A "dance user tag": one user's tag on one dance. */
export const duts = pgTable("duts", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  danceId: bigint("dance_id", { mode: "number" }).notNull(),
  userId: bigint("user_id", { mode: "number" }).notNull(),
  tagId: bigint("tag_id", { mode: "number" }).notNull(),
  ...timestamps,
});
