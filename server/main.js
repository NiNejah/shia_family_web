var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/main.ts
import { fileURLToPath } from "node:url";

// src/config.ts
import { z } from "zod";
var schema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  PUBLIC_URL: z.url({ protocol: /^https?$/ }),
  OWNER_EMAIL: z.email(),
  MEDIA_DIR: z.string().min(1).default("./data/media"),
  WEB_DIR: z.string().min(1).default("../web/dist/web/browser"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3e3),
  ALLOW_INSECURE_LAN: z.enum(["true", "false"]).default("false")
});
function isPrivateAddress(hostname) {
  const parts = hostname.split(".").map(Number);
  if (parts.length !== 4 || !/^[\d.]+$/.test(hostname)) return false;
  const [a, b] = parts;
  return a === 10 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168;
}
function loadConfig(env) {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const names = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0])))];
    throw new Error(`Missing or invalid settings: ${names.join(", ")}. See .env.example.`);
  }
  const values = parsed.data;
  const url = new URL(values.PUBLIC_URL);
  const https = url.protocol === "https:";
  const local = url.hostname === "localhost";
  const warnings = [];
  let cookieSecure = true;
  if (!https && !local) {
    if (!isPrivateAddress(url.hostname)) {
      throw new Error("PUBLIC_URL must start with https:// unless it is localhost.");
    }
    if (values.ALLOW_INSECURE_LAN !== "true") {
      throw new Error(
        "PUBLIC_URL is not encrypted. To test on a private network, set ALLOW_INSECURE_LAN=true."
      );
    }
    cookieSecure = false;
    warnings.push(
      "Traffic is not encrypted (ALLOW_INSECURE_LAN). Use this only for testing, with made-up nicknames."
    );
  }
  return {
    databaseUrl: values.DATABASE_URL,
    publicOrigin: url.origin,
    ownerEmail: values.OWNER_EMAIL,
    mediaDir: values.MEDIA_DIR,
    webDir: values.WEB_DIR,
    port: values.PORT,
    cookieSecure,
    behindProxy: https,
    warnings
  };
}

// src/db/client.ts
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

// src/db/schema/index.ts
var schema_exports = {};
__export(schema_exports, {
  answer: () => answer,
  buzz: () => buzz,
  category: () => category,
  gameEvent: () => gameEvent,
  gameSession: () => gameSession,
  host: () => host,
  loginSession: () => loginSession,
  media: () => media,
  player: () => player,
  question: () => question,
  round: () => round,
  scoreEntry: () => scoreEntry,
  setupToken: () => setupToken,
  team: () => team
});

// ../shared/src/constants.ts
var MAX_PLAYERS = 30;
var MAX_DISPLAYS = 5;
var MAX_SESSION_QUESTIONS = 200;
var NICKNAME_MAX = 20;
var PENALTY_SECONDS = 5;
var MAX_POINTS_CHANGE = 1e6;
var languages = ["ar", "fr", "en"];
var questionTypes = ["buzzer", "choice", "true_false", "typed"];
var difficulties = ["easy", "medium", "hard"];
var scoringModes = ["fixed", "speed"];
var sessionStatuses = ["draft", "lobby", "running", "paused", "finished"];
var roundStatuses = ["pending", "ready", "open", "floor", "closed", "revealed"];
var roundOutcomes = ["correct", "unanswered", "skipped"];
var relanceRules = ["none", "penalty", "exclude"];
var scoreReasons = ["correct", "incorrect", "bonus", "penalty", "manual", "undo"];
var teamColors = ["blue", "gold", "green", "red", "purple", "teal"];
var systemCategories = [
  "sports",
  "cinema_tv",
  "music",
  "general_knowledge",
  "history",
  "geography",
  "science",
  "religion"
];
var defaultSettings = {
  team_mode: false,
  team_choice: "player",
  relance_rule: "penalty",
  timer_on_buzz: "pause",
  on_expiry: "wait",
  ranking_visible: true,
  sound: true
};

// ../shared/src/messages.ts
import { z as z2 } from "zod";
var MAX_COMMAND_BYTES = 16384;
var id = z2.uuid();
var none = z2.strictObject({});
var seconds = z2.number().int().min(1).max(600);
var points = z2.number().int().min(-MAX_POINTS_CHANGE).max(MAX_POINTS_CHANGE);
var questionPoints = z2.number().int().min(0).max(1e4);
var expected = z2.strictObject({
  roundId: id,
  opening: z2.number().int().min(0),
  status: z2.enum(roundStatuses)
});
var onRound = z2.strictObject({ expect: expected });
var timed = z2.strictObject({ expect: expected, seconds });
var settingsSchema = z2.strictObject({
  team_mode: z2.boolean(),
  team_choice: z2.enum(["player", "host"]),
  relance_rule: z2.enum(relanceRules),
  timer_on_buzz: z2.enum(["pause", "continue"]),
  on_expiry: z2.enum(["wait", "reveal"]),
  ranking_visible: z2.boolean(),
  sound: z2.boolean()
}).partial();
var settingsUpdate = settingsSchema.refine((value) => Object.keys(value).length > 0);
var teamName = z2.string().trim().min(1).max(30);
var mediaFailed = z2.strictObject({ roundId: id });
var playerCommands = {
  buzz: z2.strictObject({ roundId: id, opening: z2.number().int().min(1) }),
  "answer.submit": z2.strictObject({ roundId: id, value: z2.string().trim().min(1).max(200) }),
  "team.choose": z2.strictObject({ teamId: id }),
  "media.failed": mediaFailed
};
var displayCommands = { "media.failed": mediaFailed };
var hostCommands = {
  "game.start": none,
  "game.pause": none,
  "game.resume": none,
  "game.end": z2.strictObject({ confirmed: z2.literal(true) }),
  "room.setLocked": z2.strictObject({ locked: z2.boolean() }),
  "player.rename": z2.strictObject({ playerId: id, nickname: z2.string().max(100) }),
  "player.remove": z2.strictObject({ playerId: id }),
  "player.setTeam": z2.strictObject({ playerId: id, teamId: id.nullable() }),
  "team.create": z2.strictObject({ name: teamName, color: z2.enum(teamColors) }),
  "team.update": z2.strictObject({ teamId: id, name: teamName, color: z2.enum(teamColors) }),
  "team.delete": z2.strictObject({ teamId: id }),
  "round.addQuick": z2.strictObject({
    text: z2.string().trim().max(500).optional(),
    durationSeconds: z2.number().int().min(5).max(600).optional(),
    points: questionPoints.optional()
  }),
  "round.goTo": z2.strictObject({ roundId: id, from: id.nullable() }),
  "round.show": onRound,
  "round.open": onRound,
  "round.close": onRound,
  "round.reveal": onRound,
  "timer.pause": onRound,
  "timer.resume": onRound,
  "timer.reset": onRound,
  "timer.set": timed,
  "timer.add": timed,
  "floor.correct": z2.strictObject({ expect: expected, points: questionPoints.optional() }),
  "floor.relance": z2.strictObject({
    expect: expected,
    rule: z2.enum(relanceRules),
    addSeconds: seconds.optional()
  }),
  "answer.judge": z2.strictObject({
    roundId: id,
    answerIds: z2.array(id).min(1).max(30),
    isCorrect: z2.boolean()
  }),
  "score.add": z2.strictObject({
    playerId: id.optional(),
    teamId: id.optional(),
    points: points.refine((value) => value !== 0),
    reason: z2.enum(["bonus", "penalty", "manual"])
  }).refine((value) => value.playerId === void 0 !== (value.teamId === void 0)),
  "score.undo": z2.strictObject({ entryId: id }),
  "settings.update": settingsUpdate,
  "podium.next": none,
  "podium.skip": none
};
var commandsByRole = { player: playerCommands, display: displayCommands, host: hostCommands };
var envelope = z2.strictObject({ commandId: z2.uuid(), type: z2.string(), data: z2.unknown() });
function parseCommand(role, message) {
  const parsed = envelope.safeParse(message);
  if (!parsed.success) return { ok: false, code: "INVALID" };
  const { commandId, type } = parsed.data;
  const known = Object.values(commandsByRole).some((commands) => Object.hasOwn(commands, type));
  if (!known) return { ok: false, code: "INVALID" };
  const allowed2 = commandsByRole[role];
  if (!Object.hasOwn(allowed2, type)) return { ok: false, code: "NOT_ALLOWED" };
  const data = allowed2[type].safeParse(parsed.data.data);
  if (!data.success) return { ok: false, code: "INVALID" };
  return { ok: true, command: { commandId, type, data: data.data } };
}

// ../shared/src/questions.ts
import { z as z3 } from "zod";
var choiceSchema = z3.strictObject({
  id: z3.string().min(1).max(40),
  text: z3.string().trim().min(1).max(200)
});
var questionInput = z3.strictObject({
  language: z3.enum(languages),
  type: z3.enum(questionTypes),
  difficulty: z3.enum(difficulties),
  categoryId: z3.uuid(),
  text: z3.string().trim().min(1).max(500),
  choices: z3.array(choiceSchema).max(6),
  correctAnswer: z3.string().trim().min(1).max(500),
  hostNotes: z3.string().trim().max(1e3),
  mediaId: z3.uuid().nullable(),
  durationSeconds: z3.number().int().min(5).max(600),
  points: z3.number().int().min(0).max(1e4),
  deduction: z3.number().int().min(0).max(1e4),
  scoringMode: z3.enum(scoringModes)
}).superRefine((question2, context) => {
  const wrong = (path) => context.addIssue({ code: "custom", path: [path] });
  const ids = question2.choices.map((choice) => choice.id);
  if (question2.type === "choice") {
    if (ids.length < 2 || new Set(ids).size !== ids.length) wrong("choices");
    if (!ids.includes(question2.correctAnswer)) wrong("correctAnswer");
  } else if (ids.length > 0) {
    wrong("choices");
  }
  if (question2.type === "true_false" && !["true", "false"].includes(question2.correctAnswer)) {
    wrong("correctAnswer");
  }
  if (question2.type === "buzzer" && question2.scoringMode === "speed") wrong("scoringMode");
});
var categoryInput = z3.strictObject({ name: z3.string().trim().min(1).max(60) });

// src/db/schema/accounts.ts
import { sql as sql2 } from "drizzle-orm";
import { check, index, pgTable, text, uniqueIndex, uuid as uuid2 } from "drizzle-orm/pg-core";

// src/db/schema/columns.ts
import { sql } from "drizzle-orm";
import { timestamp, uuid } from "drizzle-orm/pg-core";
var id2 = () => uuid("id").primaryKey().default(sql`gen_random_uuid()`);
var time = (name) => timestamp(name, { withTimezone: true, precision: 3 });
var createdAt = () => time("created_at").notNull().defaultNow();

// src/db/schema/accounts.ts
var host = pgTable(
  "host",
  {
    id: id2(),
    email: text("email").notNull(),
    displayName: text("display_name").notNull(),
    passwordHash: text("password_hash"),
    role: text("role", { enum: ["owner", "host"] }).notNull(),
    language: text("language", { enum: languages }).notNull(),
    disabledAt: time("disabled_at"),
    createdAt: createdAt()
  },
  (t) => [
    uniqueIndex("host_email_unique").on(sql2`lower(${t.email})`),
    check("host_name_length", sql2`char_length(${t.displayName}) between 1 and 60`),
    check("host_role_values", sql2`${t.role} in ('owner', 'host')`),
    check("host_language_values", sql2`${t.language} in ('ar', 'fr', 'en')`)
  ]
);
var loginSession = pgTable(
  "login_session",
  {
    id: id2(),
    hostId: uuid2("host_id").notNull().references(() => host.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: time("expires_at").notNull(),
    createdAt: createdAt()
  },
  (t) => [index("login_session_host").on(t.hostId)]
);
var setupToken = pgTable(
  "setup_token",
  {
    id: id2(),
    hostId: uuid2("host_id").notNull().references(() => host.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: time("expires_at").notNull(),
    usedAt: time("used_at"),
    createdAt: createdAt()
  },
  (t) => [index("setup_token_host").on(t.hostId)]
);

// src/db/schema/activity.ts
import { sql as sql5 } from "drizzle-orm";
import {
  boolean as boolean2,
  check as check4,
  doublePrecision,
  foreignKey,
  index as index4,
  integer as integer3,
  jsonb as jsonb3,
  pgTable as pgTable4,
  text as text4,
  unique as unique2,
  uuid as uuid5
} from "drizzle-orm/pg-core";

// src/db/schema/games.ts
import { sql as sql4 } from "drizzle-orm";
import {
  boolean,
  check as check3,
  index as index3,
  integer as integer2,
  jsonb as jsonb2,
  pgTable as pgTable3,
  text as text3,
  unique,
  uniqueIndex as uniqueIndex3,
  uuid as uuid4
} from "drizzle-orm/pg-core";

// src/db/schema/library.ts
import { sql as sql3 } from "drizzle-orm";
import {
  check as check2,
  index as index2,
  integer,
  jsonb,
  pgTable as pgTable2,
  text as text2,
  uniqueIndex as uniqueIndex2,
  uuid as uuid3
} from "drizzle-orm/pg-core";
var category = pgTable2(
  "category",
  {
    id: id2(),
    name: text2("name"),
    systemKey: text2("system_key", { enum: systemCategories }).unique(),
    createdBy: uuid3("created_by").references(() => host.id),
    createdAt: createdAt()
  },
  (t) => [
    uniqueIndex2("category_name_unique").on(sql3`lower(${t.name})`),
    check2("category_name_or_key", sql3`${t.name} is not null or ${t.systemKey} is not null`),
    check2("category_name_length", sql3`char_length(${t.name}) between 1 and 60`)
  ]
);
var media = pgTable2("media", {
  id: id2(),
  uploadedBy: uuid3("uploaded_by").notNull().references(() => host.id),
  kind: text2("kind", { enum: ["image", "audio"] }).notNull(),
  storageName: text2("storage_name").notNull().unique(),
  mimeType: text2("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  altText: text2("alt_text").notNull().default(""),
  createdAt: createdAt()
});
var question = pgTable2(
  "question",
  {
    id: id2(),
    authorId: uuid3("author_id").notNull().references(() => host.id),
    categoryId: uuid3("category_id").notNull().references(() => category.id),
    language: text2("language", { enum: languages }).notNull(),
    type: text2("type", { enum: questionTypes }).notNull(),
    difficulty: text2("difficulty", { enum: difficulties }).notNull(),
    text: text2("text").notNull(),
    choices: jsonb("choices").$type().notNull().default([]),
    correctAnswer: text2("correct_answer").notNull(),
    hostNotes: text2("host_notes").notNull().default(""),
    mediaId: uuid3("media_id").references(() => media.id),
    durationSeconds: integer("duration_seconds").notNull().default(30),
    points: integer("points").notNull().default(10),
    deduction: integer("deduction").notNull().default(0),
    scoringMode: text2("scoring_mode", { enum: scoringModes }).notNull().default("fixed"),
    createdAt: createdAt(),
    updatedAt: time("updated_at").notNull().defaultNow()
  },
  (t) => [
    index2("question_created").on(t.createdAt, t.id),
    index2("question_category").on(t.categoryId),
    index2("question_author").on(t.authorId),
    index2("question_media").on(t.mediaId),
    check2("question_type_values", sql3`${t.type} in ('buzzer', 'choice', 'true_false', 'typed')`),
    check2("question_difficulty_values", sql3`${t.difficulty} in ('easy', 'medium', 'hard')`),
    check2("question_language_values", sql3`${t.language} in ('ar', 'fr', 'en')`),
    check2("question_text_length", sql3`char_length(${t.text}) between 1 and 500`),
    check2("question_notes_length", sql3`char_length(${t.hostNotes}) <= 1000`),
    check2("question_duration_range", sql3`${t.durationSeconds} between 5 and 600`),
    check2("question_points_range", sql3`${t.points} between 0 and 10000`),
    check2("question_deduction_range", sql3`${t.deduction} between 0 and 10000`),
    check2("question_speed_types", sql3`${t.scoringMode} = 'fixed' or ${t.type} <> 'buzzer'`)
  ]
);

// src/db/schema/games.ts
var gameSession = pgTable3(
  "game_session",
  {
    id: id2(),
    hostId: uuid4("host_id").notNull().references(() => host.id),
    title: text3("title").notNull(),
    status: text3("status", { enum: sessionStatuses }).notNull().default("draft"),
    roomCode: text3("room_code"),
    locked: boolean("locked").notNull().default(false),
    settings: jsonb2("settings").$type().notNull(),
    liveState: jsonb2("live_state").$type(),
    stateVersion: integer2("state_version").notNull().default(0),
    hostLostAt: time("host_lost_at"),
    startedAt: time("started_at"),
    finishedAt: time("finished_at"),
    endReason: text3("end_reason", { enum: ["host", "host_timeout", "owner"] }),
    createdAt: createdAt()
  },
  (t) => [
    uniqueIndex3("game_session_room_code_unique").on(t.roomCode).where(sql4`${t.status} in ('lobby', 'running', 'paused')`),
    index3("game_session_host").on(t.hostId, t.createdAt),
    check3("game_session_title_length", sql4`char_length(${t.title}) between 1 and 80`),
    check3("game_session_room_code_format", sql4`${t.roomCode} ~ '^[0-9]{6}$'`),
    check3(
      "game_session_status_values",
      sql4`${t.status} in ('draft', 'lobby', 'running', 'paused', 'finished')`
    )
  ]
);
var team = pgTable3(
  "team",
  {
    id: id2(),
    sessionId: uuid4("session_id").notNull().references(() => gameSession.id, { onDelete: "cascade" }),
    name: text3("name").notNull(),
    color: text3("color", { enum: teamColors }).notNull(),
    createdAt: createdAt()
  },
  (t) => [unique("team_name_unique").on(t.sessionId, t.name)]
);
var player = pgTable3(
  "player",
  {
    id: id2(),
    sessionId: uuid4("session_id").notNull().references(() => gameSession.id, { onDelete: "cascade" }),
    teamId: uuid4("team_id").references(() => team.id, { onDelete: "set null" }),
    nickname: text3("nickname").notNull(),
    nicknameKey: text3("nickname_key").notNull(),
    tokenHash: text3("token_hash").notNull().unique(),
    eligibleFrom: integer2("eligible_from").notNull(),
    removedAt: time("removed_at"),
    createdAt: createdAt()
  },
  (t) => [
    uniqueIndex3("player_nickname_unique").on(t.sessionId, t.nicknameKey).where(sql4`${t.removedAt} is null`),
    index3("player_team").on(t.teamId)
  ]
);
var round = pgTable3(
  "round",
  {
    id: id2(),
    sessionId: uuid4("session_id").notNull().references(() => gameSession.id, { onDelete: "cascade" }),
    position: integer2("position").notNull(),
    questionId: uuid4("question_id").references(() => question.id, { onDelete: "set null" }),
    snapshot: jsonb2("snapshot").$type().notNull(),
    status: text3("status", { enum: roundStatuses }).notNull().default("pending"),
    outcome: text3("outcome", { enum: roundOutcomes }),
    openedAt: time("opened_at"),
    closedAt: time("closed_at"),
    createdAt: createdAt()
  },
  (t) => [
    unique("round_position_unique").on(t.sessionId, t.position),
    index3("round_question").on(t.questionId)
  ]
);

// src/db/schema/activity.ts
var roundId = () => uuid5("round_id").notNull().references(() => round.id, { onDelete: "cascade" });
var playerId = () => uuid5("player_id").notNull().references(() => player.id, { onDelete: "cascade" });
var sessionId = () => uuid5("session_id").notNull().references(() => gameSession.id, { onDelete: "cascade" });
var buzz = pgTable4(
  "buzz",
  {
    id: id2(),
    roundId: roundId(),
    playerId: playerId(),
    opening: integer3("opening").notNull(),
    receivedAt: time("received_at").notNull(),
    delayMs: doublePrecision("delay_ms").notNull(),
    adjustedAt: time("adjusted_at").notNull(),
    result: text4("result", { enum: ["won", "lost", "rejected"] }).notNull(),
    verdict: text4("verdict", { enum: ["correct", "incorrect"] }),
    createdAt: createdAt()
  },
  (t) => [
    unique2("buzz_once").on(t.roundId, t.playerId, t.opening),
    index4("buzz_player").on(t.playerId)
  ]
);
var answer = pgTable4(
  "answer",
  {
    id: id2(),
    roundId: roundId(),
    playerId: playerId(),
    value: text4("value").notNull(),
    receivedAt: time("received_at").notNull(),
    isCorrect: boolean2("is_correct"),
    overridden: boolean2("overridden").notNull().default(false),
    createdAt: createdAt()
  },
  (t) => [unique2("answer_once").on(t.roundId, t.playerId), index4("answer_player").on(t.playerId)]
);
var scoreEntry = pgTable4(
  "score_entry",
  {
    id: id2(),
    sessionId: sessionId(),
    playerId: uuid5("player_id").references(() => player.id, { onDelete: "cascade" }),
    teamId: uuid5("team_id").references(() => team.id, { onDelete: "cascade" }),
    roundId: uuid5("round_id").references(() => round.id, { onDelete: "cascade" }),
    points: integer3("points").notNull(),
    reason: text4("reason", { enum: scoreReasons }).notNull(),
    reversesId: uuid5("reverses_id").unique("score_entry_reverses_id_unique"),
    createdAt: createdAt()
  },
  (t) => [
    foreignKey({
      name: "score_entry_reverses_id_fk",
      columns: [t.reversesId],
      foreignColumns: [t.id]
    }).onDelete("cascade"),
    index4("score_entry_session").on(t.sessionId),
    check4("score_entry_one_target", sql5`num_nonnulls(${t.playerId}, ${t.teamId}) = 1`),
    check4(
      "score_entry_points_range",
      sql5`${t.points} <> 0 and ${t.points} between -1000000 and 1000000`
    )
  ]
);
var gameEvent = pgTable4(
  "game_event",
  {
    id: id2(),
    sessionId: sessionId(),
    sequence: integer3("sequence").notNull(),
    commandId: uuid5("command_id").notNull(),
    actor: text4("actor", { enum: ["host", "player", "owner", "system"] }).notNull(),
    type: text4("type").notNull(),
    data: jsonb3("data").notNull(),
    createdAt: createdAt()
  },
  (t) => [
    unique2("game_event_sequence").on(t.sessionId, t.sequence),
    unique2("game_event_command").on(t.sessionId, t.commandId)
  ]
);

// src/db/seed.ts
async function seedCategories(db) {
  await db.insert(category).values(systemCategories.map((systemKey) => ({ systemKey }))).onConflictDoNothing({ target: category.systemKey });
}

// src/db/client.ts
function connect(url) {
  const options = { connectionString: url, max: 10, pipeline: true };
  const pool = new pg.Pool(options);
  pool.on("error", () => void 0);
  return { db: drizzle(pool, { schema: schema_exports }), close: () => pool.end() };
}
async function migrateAndSeed(db, migrationsFolder) {
  await migrate(db, { migrationsFolder });
  await seedCategories(db);
}

// src/game/clock.ts
var systemClock = {
  now: () => performance.timeOrigin + performance.now()
};

// src/http/app.ts
import { resolve as resolve2 } from "node:path";
import fastifyCompress from "@fastify/compress";
import fastifyCookie from "@fastify/cookie";
import fastifyHelmet from "@fastify/helmet";
import fastifyMultipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import { sql as sql9 } from "drizzle-orm";
import { fastify, LogController } from "fastify";

// src/http/admin-sessions.ts
import { eq as eq4 } from "drizzle-orm";
import { z as z6 } from "zod";

// src/db/queries/sessions.ts
import { and, asc, eq } from "drizzle-orm";
async function findOwnSession(db, id3, hostId) {
  const [row] = await db.select().from(gameSession).where(and(eq(gameSession.id, id3), eq(gameSession.hostId, hostId)));
  return row;
}
var sessionRounds = (db, sessionId2) => db.select().from(round).where(eq(round.sessionId, sessionId2)).orderBy(asc(round.position));
var toSessionItem = (row) => ({
  id: row.id,
  title: row.title,
  status: row.status,
  roomCode: row.roomCode,
  createdAt: row.createdAt.toISOString(),
  finishedAt: row.finishedAt?.toISOString() ?? null
});
async function toSessionDetails(db, row) {
  const rounds = await sessionRounds(db, row.id);
  return {
    ...toSessionItem(row),
    settings: row.settings,
    questions: rounds.map(({ id: id3, questionId, snapshot }) => ({
      roundId: id3,
      questionId,
      text: snapshot.text,
      type: snapshot.type
    }))
  };
}

// src/http/errors.ts
var statuses = {
  NOT_SIGNED_IN: 401,
  WRONG_LOGIN: 401,
  NOT_ALLOWED: 403,
  WRONG_PASSWORD: 403,
  NOT_FOUND: 404,
  ROOM_NOT_FOUND: 404,
  CONFLICT: 409,
  EMAIL_TAKEN: 409,
  NAME_TAKEN: 409,
  LAST_OWNER: 409,
  CATEGORY_IN_USE: 409,
  ROOM_LOCKED: 409,
  ROOM_FULL: 409,
  NICKNAME_TAKEN: 409,
  NOT_VALID_NOW: 409,
  GAME_FINISHED: 409,
  TOO_LARGE: 413,
  TOO_MANY_ATTEMPTS: 429,
  INTERNAL: 500
};
var AppError = class extends Error {
  constructor(code, fields) {
    super(code);
    this.code = code;
    this.fields = fields;
    this.status = statuses[code] ?? 400;
  }
  code;
  fields;
  status;
  body() {
    return this.fields ? { code: this.code, fields: this.fields } : { code: this.code };
  }
};
function parse(schema2, value) {
  const parsed = schema2.safeParse(value ?? {});
  if (parsed.success) return parsed.data;
  const fields = {};
  for (const issue of parsed.error.issues) {
    const names = issue.code === "unrecognized_keys" ? issue.keys : issue.path.slice(0, 1);
    for (const name of names) fields[String(name)] = "INVALID";
  }
  throw new AppError("INVALID", fields);
}
function accepted(reply) {
  if (!reply.ok) throw new AppError(reply.code);
}
function violatedConstraint(error) {
  return error.cause?.constraint;
}

// src/http/guards.ts
import { and as and2, eq as eq2, gt, isNull } from "drizzle-orm";
import { z as z4 } from "zod";

// src/http/tokens.ts
import { createHash, randomBytes } from "node:crypto";
var createToken = () => randomBytes(32).toString("base64url");
var hashToken = (token) => createHash("sha256").update(token).digest("base64url");

// src/http/guards.ts
var COOKIE = "sid";
async function findLogin(db, token, now) {
  if (!token) return null;
  const [row] = await db.select({
    id: host.id,
    loginId: loginSession.id,
    email: host.email,
    displayName: host.displayName,
    role: host.role,
    language: host.language,
    passwordHash: host.passwordHash
  }).from(loginSession).innerJoin(host, eq2(host.id, loginSession.hostId)).where(
    and2(
      eq2(loginSession.tokenHash, hashToken(token)),
      gt(loginSession.expiresAt, new Date(now)),
      isNull(host.disabledAt)
    )
  );
  return row ?? null;
}
function createGuards(db, clock) {
  const requireHost = async (request) => {
    const found = await findLogin(db, request.cookies[COOKIE], clock.now());
    if (!found) throw new AppError("NOT_SIGNED_IN");
    return found;
  };
  return {
    host: requireHost,
    async owner(request) {
      const found = await requireHost(request);
      if (found.role !== "owner") throw new AppError("NOT_ALLOWED");
      return found;
    }
  };
}
function idParam(request) {
  const parsed = z4.object({ id: z4.uuid() }).safeParse(request.params);
  if (!parsed.success) throw new AppError("NOT_FOUND");
  return parsed.data.id;
}

// src/http/pages.ts
import { and as and3, desc, eq as eq3, lt, or } from "drizzle-orm";
import { z as z5 } from "zod";
var pageQuery = {
  cursor: z5.string().max(200).optional(),
  limit: z5.coerce.number().int().min(1).max(100).default(50)
};
function newestFirst(table) {
  return [desc(table.createdAt), desc(table.id)];
}
function after(table, cursor) {
  if (!cursor) return void 0;
  const [time2, id3] = Buffer.from(cursor, "base64url").toString().split("|");
  const createdAt2 = new Date(Number(time2));
  if (!time2 || Number.isNaN(createdAt2.getTime()) || !z5.uuid().safeParse(id3).success) {
    throw new AppError("INVALID", { cursor: "INVALID" });
  }
  return or(lt(table.createdAt, createdAt2), and3(eq3(table.createdAt, createdAt2), lt(table.id, id3)));
}
function toPage(rows, limit, map) {
  const shown = rows.slice(0, limit);
  const last = shown.at(-1);
  const nextCursor = rows.length > limit && last ? Buffer.from(`${last.createdAt.getTime()}|${last.id}`).toString("base64url") : null;
  return { items: shown.map(map), nextCursor };
}

// src/http/admin-sessions.ts
var adminSessionRoutes = (app, { db, guards, rooms }) => {
  app.get("/admin/sessions", async (request) => {
    await guards.owner(request);
    const { cursor, limit } = parse(z6.strictObject(pageQuery), request.query);
    const { id: id3, title: title2, status, roomCode, createdAt: createdAt2, finishedAt } = gameSession;
    const { displayName: hostName, disabledAt } = host;
    const rows = await db.select({ id: id3, title: title2, status, roomCode, createdAt: createdAt2, finishedAt, hostName, disabledAt }).from(gameSession).innerJoin(host, eq4(host.id, gameSession.hostId)).where(after(gameSession, cursor)).orderBy(...newestFirst(gameSession)).limit(limit + 1);
    return toPage(rows, limit, (row) => ({
      ...toSessionItem(row),
      hostName: row.hostName,
      hostDisabled: row.disabledAt !== null
    }));
  });
  app.post("/admin/sessions/:id/end", async (request, reply) => {
    await guards.owner(request);
    const [found] = await db.select({ id: gameSession.id, disabledAt: host.disabledAt }).from(gameSession).innerJoin(host, eq4(host.id, gameSession.hostId)).where(eq4(gameSession.id, idParam(request)));
    if (!found) throw new AppError("NOT_FOUND");
    const room = found.disabledAt ? await rooms.get(found.id) : void 0;
    if (!room) throw new AppError("NOT_VALID_NOW");
    accepted(await room.system({ type: "game.forceEnd", data: {} }, { role: "owner" }));
    return reply.code(204).send();
  });
};

// src/http/auth.ts
import { hash, verify } from "@node-rs/argon2";
import { and as and4, eq as eq5, gt as gt2, isNull as isNull2, ne, sql as sql6 } from "drizzle-orm";
import { z as z7 } from "zod";

// src/http/limiter.ts
var FailureLimiter = class {
  constructor(clock, limit, windowMs) {
    this.clock = clock;
    this.limit = limit;
    this.windowMs = windowMs;
  }
  clock;
  limit;
  windowMs;
  failures = /* @__PURE__ */ new Map();
  recent(key) {
    const since = this.clock.now() - this.windowMs;
    return (this.failures.get(key) ?? []).filter((time2) => time2 > since);
  }
  check(key) {
    if (this.recent(key).length >= this.limit) throw new AppError("TOO_MANY_ATTEMPTS");
  }
  fail(key) {
    if (this.failures.size > 1e4) this.forgetOld();
    this.failures.set(key, [...this.recent(key), this.clock.now()]);
  }
  clear(key) {
    this.failures.delete(key);
  }
  forgetOld() {
    for (const key of this.failures.keys()) {
      if (this.recent(key).length === 0) this.failures.delete(key);
    }
  }
};

// src/http/auth.ts
var LOGIN_DAYS = 30;
var SETUP_HOURS = 72;
var password = z7.string().min(10).max(200);
async function createLogin(db, hostId, now) {
  const token = createToken();
  const expiresAt = new Date(now.getTime() + LOGIN_DAYS * 864e5);
  await db.insert(loginSession).values({ hostId, tokenHash: hashToken(token), expiresAt });
  return token;
}
async function issueSetupToken(db, hostId, now) {
  const token = createToken();
  const expiresAt = new Date(now + SETUP_HOURS * 36e5);
  await db.transaction(async (tx) => {
    await tx.delete(setupToken).where(eq5(setupToken.hostId, hostId));
    await tx.insert(setupToken).values({ hostId, tokenHash: hashToken(token), expiresAt });
  });
  return token;
}
async function ensureOwner(db, email, now) {
  let [owner] = await db.select().from(host).where(eq5(host.role, "owner")).orderBy(sql6`${host.passwordHash} is null`, host.createdAt).limit(1);
  if (!owner) {
    [owner] = await db.insert(host).values({ email, displayName: "Owner", role: "owner", language: "en" }).returning();
  }
  return owner.passwordHash ? null : issueSetupToken(db, owner.id, now);
}
var toAccount = ({ id: id3, email, displayName, role, language }) => ({
  id: id3,
  email,
  displayName,
  role,
  language
});
var authRoutes = (app, { db, clock, config, guards, connections }) => {
  const failures = new FailureLimiter(clock, 10, 15 * 6e4);
  const placeholder = hash("placeholder");
  const signIn = async (reply, account) => {
    const token = await createLogin(db, account.id, new Date(clock.now()));
    reply.setCookie(COOKIE, token, {
      path: "/",
      httpOnly: true,
      secure: config.cookieSecure,
      sameSite: "strict",
      maxAge: LOGIN_DAYS * 86400
    });
    return toAccount(account);
  };
  app.post("/auth/login", async (request, reply) => {
    const input = parse(
      z7.strictObject({ email: z7.string().max(320), password: z7.string().max(200) }),
      request.body
    );
    const email = input.email.trim().toLowerCase();
    const key = `${email}|${request.ip}`;
    failures.check(key);
    const [found] = await db.select().from(host).where(and4(eq5(sql6`lower(${host.email})`, email), isNull2(host.disabledAt)));
    const matches = await verify(found?.passwordHash ?? await placeholder, input.password);
    if (!found?.passwordHash || !matches) {
      failures.fail(key);
      throw new AppError("WRONG_LOGIN");
    }
    failures.clear(key);
    return signIn(reply, found);
  });
  app.post("/auth/logout", async (request, reply) => {
    const { loginId } = await guards.host(request);
    await db.delete(loginSession).where(eq5(loginSession.id, loginId));
    connections.disconnectHosts((login) => login.loginId === loginId);
    return reply.clearCookie(COOKIE, { path: "/" }).code(204).send();
  });
  app.get("/auth/me", async (request) => toAccount(await guards.host(request)));
  app.patch("/auth/me", async (request) => {
    const me = await guards.host(request);
    const input = parse(
      z7.strictObject({
        displayName: z7.string().trim().min(1).max(60).optional(),
        language: z7.enum(languages).optional(),
        password: password.optional(),
        currentPassword: z7.string().max(200).optional()
      }),
      request.body
    );
    const { currentPassword, password: next, ...changes } = input;
    let passwordHash;
    if (next !== void 0) {
      const key = `${me.id}|${request.ip}`;
      failures.check(key);
      if (!await verify(me.passwordHash, currentPassword ?? "")) {
        failures.fail(key);
        throw new AppError("WRONG_PASSWORD");
      }
      passwordHash = await hash(next);
    }
    if (Object.keys(changes).length > 0 || passwordHash) {
      await db.update(host).set({ ...changes, ...passwordHash && { passwordHash } }).where(eq5(host.id, me.id));
    }
    if (passwordHash) {
      await db.delete(loginSession).where(and4(eq5(loginSession.hostId, me.id), ne(loginSession.id, me.loginId)));
      connections.disconnectHosts((login) => login.id === me.id && login.loginId !== me.loginId);
    }
    return toAccount({ ...me, ...changes });
  });
  app.post("/auth/setup", async (request, reply) => {
    const input = parse(z7.strictObject({ token: z7.string().max(200), password }), request.body);
    const passwordHash = await hash(input.password);
    const now = new Date(clock.now());
    const account = await db.transaction(async (tx) => {
      const [used] = await tx.update(setupToken).set({ usedAt: now }).where(
        and4(
          eq5(setupToken.tokenHash, hashToken(input.token)),
          isNull2(setupToken.usedAt),
          gt2(setupToken.expiresAt, now)
        )
      ).returning();
      if (!used) throw new AppError("LINK_INVALID");
      const [updated] = await tx.update(host).set({ passwordHash }).where(and4(eq5(host.id, used.hostId), isNull2(host.disabledAt))).returning();
      if (!updated) throw new AppError("LINK_INVALID");
      await tx.delete(loginSession).where(eq5(loginSession.hostId, updated.id));
      return updated;
    });
    connections.disconnectHosts((login) => login.id === account.id);
    return signIn(reply, account);
  });
};

// src/http/categories.ts
import { asc as asc2, count, eq as eq6 } from "drizzle-orm";
import { z as z8 } from "zod";
var canEdit = (row, me) => me.role === "owner" || row.createdBy === me.id;
var toItem = (row, me, questionCount = 0) => ({
  id: row.id,
  name: row.name,
  systemKey: row.systemKey,
  questionCount,
  canEdit: canEdit(row, me)
});
function nameTaken(error) {
  if (violatedConstraint(error) === "category_name_unique") {
    throw new AppError("NAME_TAKEN", { name: "NAME_TAKEN" });
  }
  throw error;
}
var categoryRoutes = (app, { db, guards }) => {
  const requireEditable = async (id3, me) => {
    const [row] = await db.select().from(category).where(eq6(category.id, id3));
    if (!row) throw new AppError("NOT_FOUND");
    if (!canEdit(row, me)) throw new AppError("NOT_ALLOWED");
    return row;
  };
  app.get("/categories", async (request) => {
    const me = await guards.host(request);
    const rows = await db.select({ row: category, questions: count(question.id) }).from(category).leftJoin(question, eq6(question.categoryId, category.id)).groupBy(category.id).orderBy(asc2(category.createdAt), asc2(category.id));
    return { items: rows.map((item) => toItem(item.row, me, item.questions)), nextCursor: null };
  });
  app.post("/categories", async (request, reply) => {
    const me = await guards.host(request);
    const { name } = parse(categoryInput, request.body);
    const [row] = await db.insert(category).values({ name, createdBy: me.id }).returning().catch(nameTaken);
    return reply.code(201).send(toItem(row, me));
  });
  app.patch("/categories/:id", async (request) => {
    const me = await guards.host(request);
    const { id: id3 } = await requireEditable(idParam(request), me);
    const { name } = parse(categoryInput, request.body);
    const [row] = await db.update(category).set({ name }).where(eq6(category.id, id3)).returning().catch(nameTaken);
    return toItem(row, me);
  });
  app.delete("/categories/:id", async (request, reply) => {
    const me = await guards.host(request);
    const { id: id3 } = await requireEditable(idParam(request), me);
    const { moveTo } = parse(z8.strictObject({ moveTo: z8.uuid().optional() }), request.query);
    if (moveTo === id3) throw new AppError("INVALID", { moveTo: "INVALID" });
    await db.transaction(async (tx) => {
      if (moveTo) {
        const [target] = await tx.select().from(category).where(eq6(category.id, moveTo));
        if (!target) throw new AppError("INVALID", { moveTo: "INVALID" });
        await tx.update(question).set({ categoryId: moveTo }).where(eq6(question.categoryId, id3));
      }
      await tx.delete(category).where(eq6(category.id, id3)).catch((error) => {
        if (violatedConstraint(error)?.startsWith("question_category")) {
          throw new AppError("CATEGORY_IN_USE");
        }
        throw error;
      });
    });
    return reply.code(204).send();
  });
};

// src/http/hosts.ts
import { and as and5, asc as asc3, eq as eq7, isNotNull, isNull as isNull3 } from "drizzle-orm";
import { z as z9 } from "zod";
var toHostAccount = (row) => ({
  id: row.id,
  email: row.email,
  displayName: row.displayName,
  role: row.role,
  language: row.language,
  disabled: row.disabledAt !== null,
  ready: row.passwordHash !== null
});
var hostRoutes = (app, { db, clock, config, guards, connections }) => {
  const setupLink = async (hostId) => `${config.publicOrigin}/setup#${await issueSetupToken(db, hostId, clock.now())}`;
  app.get("/hosts", async (request) => {
    await guards.owner(request);
    const rows = await db.select().from(host).orderBy(asc3(host.createdAt));
    return { items: rows.map(toHostAccount), nextCursor: null };
  });
  app.post("/hosts", async (request, reply) => {
    await guards.owner(request);
    const input = parse(
      z9.strictObject({
        email: z9.email().max(320),
        displayName: z9.string().trim().min(1).max(60),
        language: z9.enum(languages).default("en"),
        role: z9.enum(["host", "owner"]).default("host")
      }),
      request.body
    );
    try {
      const [row] = await db.insert(host).values(input).returning();
      return await reply.code(201).send({ host: toHostAccount(row), setupLink: await setupLink(row.id) });
    } catch (error) {
      if (violatedConstraint(error) === "host_email_unique") {
        throw new AppError("EMAIL_TAKEN", { email: "EMAIL_TAKEN" });
      }
      throw error;
    }
  });
  app.post("/hosts/:id/setup-link", async (request) => {
    await guards.owner(request);
    const id3 = idParam(request);
    const [found] = await db.select({ id: host.id }).from(host).where(eq7(host.id, id3));
    if (!found) throw new AppError("NOT_FOUND");
    return { setupLink: await setupLink(id3) };
  });
  app.post("/hosts/:id/disable", async (request, reply) => {
    await guards.owner(request);
    const id3 = idParam(request);
    await db.transaction(async (tx) => {
      const others = await tx.select({ id: host.id }).from(host).where(and5(eq7(host.role, "owner"), isNull3(host.disabledAt), isNotNull(host.passwordHash))).orderBy(asc3(host.id)).for("update");
      const [target] = await tx.select().from(host).where(eq7(host.id, id3));
      if (!target) throw new AppError("NOT_FOUND");
      const isOwner = target.role === "owner" && target.passwordHash !== null;
      if (isOwner && others.every((owner) => owner.id === id3)) throw new AppError("LAST_OWNER");
      await tx.update(host).set({ disabledAt: new Date(clock.now()) }).where(eq7(host.id, id3));
      await tx.delete(loginSession).where(eq7(loginSession.hostId, id3));
    });
    connections.disconnectHosts((login) => login.id === id3);
    return reply.code(204).send();
  });
  app.post("/hosts/:id/enable", async (request, reply) => {
    await guards.owner(request);
    const updated = await db.update(host).set({ disabledAt: null }).where(eq7(host.id, idParam(request))).returning({ id: host.id });
    if (updated.length === 0) throw new AppError("NOT_FOUND");
    return reply.code(204).send();
  });
};

// src/http/media.ts
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { and as and7, eq as eq9, inArray as inArray2, lt as lt2, notExists, sql as sql8 } from "drizzle-orm";
import { fileTypeFromBuffer } from "file-type";

// src/db/queries/questions.ts
import { and as and6, eq as eq8, ilike, inArray, isNotNull as isNotNull2, notInArray, sql as sql7 } from "drizzle-orm";
import { z as z10 } from "zod";
var questionFilters = {
  q: z10.string().trim().max(200).optional(),
  category: z10.uuid().optional(),
  difficulty: z10.enum(difficulties).optional(),
  type: z10.enum(questionTypes).optional(),
  language: z10.enum(languages).optional(),
  author: z10.uuid().optional()
};
function matching(filters) {
  const text5 = filters.q?.replace(/[\\%_]/g, "\\$&");
  return and6(
    text5 ? ilike(question.text, `%${text5}%`) : void 0,
    filters.category ? eq8(question.categoryId, filters.category) : void 0,
    filters.difficulty ? eq8(question.difficulty, filters.difficulty) : void 0,
    filters.type ? eq8(question.type, filters.type) : void 0,
    filters.language ? eq8(question.language, filters.language) : void 0,
    filters.author ? eq8(question.authorId, filters.author) : void 0
  );
}
var select = (db) => db.select({
  question,
  authorName: host.displayName,
  categoryName: category.name,
  systemKey: category.systemKey,
  media
}).from(question).innerJoin(host, eq8(host.id, question.authorId)).innerJoin(category, eq8(category.id, question.categoryId)).leftJoin(media, eq8(media.id, question.mediaId));
function listQuestions(db, filters, page) {
  return select(db).where(and6(matching(filters), after(question, page.cursor))).orderBy(...newestFirst(question)).limit(page.limit + 1);
}
function allQuestions(db, filters) {
  return select(db).where(matching(filters)).orderBy(...newestFirst(question));
}
async function randomQuestionIds(db, sessionId2, wanted) {
  const used = db.select({ id: round.questionId }).from(round).where(and6(eq8(round.sessionId, sessionId2), isNotNull2(round.questionId)));
  const rows = await db.select({ id: question.id }).from(question).where(
    and6(
      inArray(question.type, wanted.types),
      inArray(question.difficulty, wanted.difficulties),
      wanted.categories ? inArray(question.categoryId, wanted.categories) : void 0,
      wanted.language ? eq8(question.language, wanted.language) : void 0,
      notInArray(question.id, used)
    )
  ).orderBy(sql7`random()`).limit(wanted.count);
  return rows.map((row) => row.id);
}
async function findQuestion(db, id3) {
  const [row] = await select(db).where(eq8(question.id, id3));
  return row;
}
async function questionsInOrder(db, ids) {
  if (ids.length === 0) return [];
  const rows = await select(db).where(inArray(question.id, ids));
  const byId = new Map(rows.map((row) => [row.question.id, row]));
  return ids.flatMap((id3) => byId.get(id3) ?? []);
}
var toMediaItem = (row) => ({
  id: row.id,
  url: `/api/media/${row.storageName}`,
  kind: row.kind,
  alt: row.altText
});
function toInput(row) {
  const { language, type, difficulty, categoryId, text: text5, choices, correctAnswer, hostNotes } = row;
  const { mediaId, durationSeconds, points: points2, deduction, scoringMode } = row;
  return {
    language,
    type,
    difficulty,
    categoryId,
    text: text5,
    choices,
    correctAnswer,
    hostNotes,
    mediaId,
    durationSeconds,
    points: points2,
    deduction,
    scoringMode
  };
}
function toQuestionItem(row, me) {
  return {
    ...toInput(row.question),
    id: row.question.id,
    authorId: row.question.authorId,
    authorName: row.authorName,
    canEdit: me.role === "owner" || row.question.authorId === me.id,
    categoryName: row.categoryName,
    systemKey: row.systemKey,
    media: row.media && toMediaItem(row.media),
    createdAt: row.question.createdAt.toISOString(),
    updatedAt: row.question.updatedAt.toISOString()
  };
}
function toSnapshot(row) {
  const {
    mediaId: _mediaId,
    categoryId: _categoryId,
    difficulty: _difficulty,
    ...copied
  } = toInput(row.question);
  return {
    ...copied,
    media: row.media && {
      id: row.media.id,
      name: row.media.storageName,
      kind: row.media.kind,
      alt: row.media.altText
    }
  };
}

// src/http/media.ts
var MB = 1024 * 1024;
var allowed = {
  "image/jpeg": { kind: "image", extension: "jpg", maxBytes: 5 * MB },
  "image/png": { kind: "image", extension: "png", maxBytes: 5 * MB },
  "image/webp": { kind: "image", extension: "webp", maxBytes: 5 * MB },
  "audio/mpeg": { kind: "audio", extension: "mp3", maxBytes: 10 * MB },
  "audio/mp4": { kind: "audio", extension: "m4a", maxBytes: 10 * MB },
  "audio/x-m4a": { kind: "audio", extension: "m4a", maxBytes: 10 * MB }
};
var DAY_MS = 864e5;
async function removeUnusedMedia(db, mediaDir, ids) {
  if (ids?.length === 0) return;
  const removed = await db.delete(media).where(
    and7(
      ids ? inArray2(media.id, ids) : lt2(media.createdAt, new Date(Date.now() - DAY_MS)),
      notExists(
        db.select({ one: sql8`1` }).from(question).where(eq9(question.mediaId, media.id))
      ),
      notExists(
        db.select({ one: sql8`1` }).from(round).where(sql8`${round.snapshot}->'media'->>'id' = ${media.id}::text`)
      )
    )
  ).returning({ name: media.storageName });
  for (const { name } of removed) {
    await unlink(join(mediaDir, name)).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}
var mediaRoutes = (app, { db, config, guards }) => {
  app.post("/media", { bodyLimit: 11 * MB }, async (request, reply) => {
    const me = await guards.host(request);
    const part = await request.file({ limits: { fileSize: 10 * MB } });
    if (!part) throw new AppError("INVALID", { file: "INVALID" });
    const content = await part.toBuffer();
    const detected = await fileTypeFromBuffer(content);
    const type = detected && allowed[detected.mime];
    if (!type) throw new AppError("MEDIA_TYPE", { file: "MEDIA_TYPE" });
    if (content.length > type.maxBytes) throw new AppError("TOO_LARGE", { file: "TOO_LARGE" });
    const alt = part.fields.alt;
    const altText = alt && "value" in alt ? String(alt.value).trim().slice(0, 200) : "";
    const storageName = `${createToken()}.${type.extension}`;
    await mkdir(config.mediaDir, { recursive: true });
    await writeFile(join(config.mediaDir, storageName), content, { flag: "wx" });
    const [row] = await db.insert(media).values({
      uploadedBy: me.id,
      kind: type.kind,
      storageName,
      mimeType: type.kind === "audio" && type.extension === "m4a" ? "audio/mp4" : detected.mime,
      sizeBytes: content.length,
      altText
    }).returning();
    return reply.code(201).send(toMediaItem(row));
  });
  app.get("/media/:name", async (request, reply) => {
    const { name } = request.params;
    const [row] = /^[\w-]+\.\w+$/.test(name) ? await db.select().from(media).where(eq9(media.storageName, name)) : [];
    if (!row) throw new AppError("NOT_FOUND");
    return reply.type(row.mimeType).header("cache-control", "private, max-age=86400, immutable").sendFile(name, resolve(config.mediaDir), { cacheControl: false });
  });
};

// src/http/question-transfer.ts
import { z as z11 } from "zod";

// src/library/question-csv.ts
import { randomUUID } from "node:crypto";
import { parse as parse2 } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";
var MAX_ROWS = 2e3;
var MAX_FILE_BYTES = 5 * 1024 * 1024;
var choiceColumns = [1, 2, 3, 4, 5, 6].map((number) => `choice_${number}`);
var columns = [
  "language",
  "type",
  "category",
  "difficulty",
  "text",
  ...choiceColumns,
  "correct",
  "duration_seconds",
  "points",
  "deduction",
  "scoring_mode",
  "host_notes"
];
var required = ["language", "type", "category", "difficulty", "text", "correct"];
var columnOf = {
  correctAnswer: "correct",
  durationSeconds: "duration_seconds",
  scoringMode: "scoring_mode",
  hostNotes: "host_notes"
};
var RISKY = /^[=+\-@']/;
var protect = (cell) => RISKY.test(cell) ? `'${cell}` : cell;
var restore = (cell) => /^'[=+\-@']/.test(cell) ? cell.slice(1) : cell;
function parseFile(file) {
  let rows;
  try {
    rows = parse2(file, {
      bom: true,
      columns: (header) => header.map((name) => name.trim().toLowerCase()),
      skip_empty_lines: true,
      relax_column_count_less: true,
      to: MAX_ROWS + 1
    });
  } catch {
    throw new AppError("CSV_INVALID");
  }
  if (rows.length > MAX_ROWS) throw new AppError("TOO_LARGE");
  if (!rows[0] || required.some((name) => !(name in rows[0]))) throw new AppError("CSV_INVALID");
  return rows;
}
function readQuestions(file, categories) {
  const categoryIds = /* @__PURE__ */ new Map();
  for (const { id: id3, name, systemKey } of categories) {
    if (systemKey) categoryIds.set(systemKey, id3);
    if (name) categoryIds.set(name.toLowerCase(), id3);
  }
  const questions = [];
  const errors = [];
  parseFile(file).forEach((cells, index5) => {
    const row = index5 + 2;
    const found = [];
    const add = (column, code) => {
      if (!found.some((error) => error.column === column)) found.push({ row, column, code });
    };
    const cell = (name) => restore((cells[name] ?? "").trim());
    const number = (name, fallback) => {
      const value = cell(name);
      return value === "" ? fallback : Number(value);
    };
    for (const name of required) if (cell(name) === "") add(name, "MISSING");
    const categoryId = categoryIds.get(cell("category").toLowerCase());
    if (!categoryId) add("category", "UNKNOWN");
    const texts = choiceColumns.map(cell);
    const count2 = texts.findLastIndex((text5) => text5 !== "") + 1;
    const type = cell("type");
    let correctAnswer = cell("correct");
    let choices = [];
    if (type === "choice") {
      for (let i = 0; i < Math.max(2, count2); i += 1) {
        if (texts[i] === "") add(choiceColumns[i], "MISSING");
      }
      choices = texts.slice(0, count2).map((text5) => ({ id: randomUUID(), text: text5 }));
      correctAnswer = /^[1-6]$/.test(correctAnswer) ? choices[Number(correctAnswer) - 1]?.id ?? "" : "";
      if (correctAnswer === "") add("correct", "INVALID");
    } else if (count2 > 0) {
      add(choiceColumns[texts.findIndex((text5) => text5 !== "")], "INVALID");
    }
    if (type === "true_false") correctAnswer = correctAnswer.toLowerCase();
    const parsed = questionInput.safeParse({
      language: cell("language"),
      type,
      difficulty: cell("difficulty"),
      categoryId: categoryId ?? "",
      text: cell("text"),
      choices,
      correctAnswer,
      hostNotes: cell("host_notes"),
      mediaId: null,
      durationSeconds: number("duration_seconds", 30),
      points: number("points", 10),
      deduction: number("deduction", 0),
      scoringMode: cell("scoring_mode") || "fixed"
    });
    if (!parsed.success) {
      for (const { path } of parsed.error.issues) {
        const [field, position] = path;
        if (field === "categoryId") continue;
        if (field === "choices") {
          if (typeof position === "number") add(choiceColumns[position], "INVALID");
          continue;
        }
        add(columnOf[String(field)] ?? String(field), "INVALID");
      }
    }
    if (found.length > 0) errors.push(...found);
    else if (parsed.success) questions.push(parsed.data);
  });
  return { questions, errors };
}
function writeQuestions(questions, categories) {
  const names = new Map(categories.map(({ id: id3, name, systemKey }) => [id3, systemKey ?? name ?? ""]));
  const rows = questions.map((question2) => {
    const position = question2.choices.findIndex((choice) => choice.id === question2.correctAnswer);
    const cells = {
      language: question2.language,
      type: question2.type,
      category: names.get(question2.categoryId) ?? "",
      difficulty: question2.difficulty,
      text: question2.text,
      correct: position >= 0 ? String(position + 1) : question2.correctAnswer,
      duration_seconds: String(question2.durationSeconds),
      points: String(question2.points),
      deduction: String(question2.deduction),
      scoring_mode: question2.scoringMode,
      host_notes: question2.hostNotes
    };
    question2.choices.forEach((choice, index5) => cells[choiceColumns[index5]] = choice.text);
    return columns.map((name) => protect(cells[name] ?? ""));
  });
  return stringify([columns, ...rows], { bom: true });
}

// src/http/question-transfer.ts
var upload = { bodyLimit: MAX_FILE_BYTES + 1e4 };
var questionTransferRoutes = (app, { db, guards }) => {
  const categories = () => db.select({ id: category.id, name: category.name, systemKey: category.systemKey }).from(category);
  const readUpload = async (request) => {
    const part = await request.file({ limits: { fileSize: MAX_FILE_BYTES } });
    if (!part) throw new AppError("INVALID", { file: "INVALID" });
    const file = (await part.toBuffer()).toString("utf8");
    return readQuestions(file, await categories());
  };
  app.post("/questions/import/preview", upload, async (request) => {
    await guards.host(request);
    const { questions, errors } = await readUpload(request);
    const valid = questions.map(({ text: text5, type, language, points: points2 }) => ({
      text: text5,
      type,
      language,
      points: points2
    }));
    return { valid, errors };
  });
  app.post("/questions/import", upload, async (request) => {
    const me = await guards.host(request);
    const { questions } = await readUpload(request);
    await db.transaction(async (tx) => {
      for (let start2 = 0; start2 < questions.length; start2 += 500) {
        const rows = questions.slice(start2, start2 + 500);
        await tx.insert(question).values(rows.map((row) => ({ ...row, authorId: me.id })));
      }
    });
    return { imported: questions.length };
  });
  app.get("/questions/export", async (request, reply) => {
    await guards.host(request);
    const filters = parse(z11.strictObject(questionFilters), request.query);
    const rows = await allQuestions(db, filters);
    const file = writeQuestions(
      rows.map((row) => toInput(row.question)),
      await categories()
    );
    return reply.type("text/csv; charset=utf-8").header("content-disposition", 'attachment; filename="questions.csv"').header("cache-control", "no-store").send(file);
  });
};

// src/http/questions.ts
import { and as and8, eq as eq10 } from "drizzle-orm";
import { z as z12 } from "zod";
function unknownReference(error) {
  const constraint = violatedConstraint(error) ?? "";
  if (constraint.startsWith("question_category")) {
    throw new AppError("INVALID", { categoryId: "INVALID" });
  }
  if (constraint.startsWith("question_media")) {
    throw new AppError("INVALID", { mediaId: "INVALID" });
  }
  throw error;
}
var questionRoutes = (app, { db, clock, config, guards }) => {
  const read = async (id3, me) => {
    const row = await findQuestion(db, id3);
    if (!row) throw new AppError("NOT_FOUND");
    return toQuestionItem(row, me);
  };
  const requireEditable = async (id3, me) => {
    const item = await read(id3, me);
    if (!item.canEdit) throw new AppError("NOT_ALLOWED");
    return item;
  };
  const insert = async (values, me) => {
    const now = new Date(clock.now());
    const [row] = await db.insert(question).values({ ...values, authorId: me.id, createdAt: now, updatedAt: now }).returning({ id: question.id }).catch(unknownReference);
    return read(row.id, me);
  };
  app.get("/questions", async (request) => {
    const me = await guards.host(request);
    const { cursor, limit, ...filters } = parse(
      z12.strictObject({ ...questionFilters, ...pageQuery }),
      request.query
    );
    const rows = await listQuestions(db, filters, { cursor, limit });
    const pageRows = rows.map((row) => ({
      row,
      id: row.question.id,
      createdAt: row.question.createdAt
    }));
    return toPage(pageRows, limit, ({ row }) => toQuestionItem(row, me));
  });
  app.post("/questions", async (request, reply) => {
    const me = await guards.host(request);
    return reply.code(201).send(await insert(parse(questionInput, request.body), me));
  });
  app.get("/questions/:id", async (request) => read(idParam(request), await guards.host(request)));
  app.put("/questions/:id", async (request) => {
    const me = await guards.host(request);
    const before = await requireEditable(idParam(request), me);
    const { updatedAt, ...body3 } = parse(
      z12.looseObject({ updatedAt: z12.iso.datetime() }),
      request.body
    );
    const values = parse(questionInput, body3);
    const changed = await db.update(question).set({ ...values, updatedAt: new Date(clock.now()) }).where(and8(eq10(question.id, before.id), eq10(question.updatedAt, new Date(updatedAt)))).returning({ id: question.id }).catch(unknownReference);
    if (changed.length === 0) throw new AppError("CONFLICT");
    if (before.mediaId && before.mediaId !== values.mediaId) {
      await removeUnusedMedia(db, config.mediaDir, [before.mediaId]);
    }
    return read(before.id, me);
  });
  app.delete("/questions/:id", async (request, reply) => {
    const me = await guards.host(request);
    const { id: id3, mediaId } = await requireEditable(idParam(request), me);
    await db.delete(question).where(eq10(question.id, id3));
    if (mediaId) await removeUnusedMedia(db, config.mediaDir, [mediaId]);
    return reply.code(204).send();
  });
  app.post("/questions/:id/copy", async (request, reply) => {
    const me = await guards.host(request);
    const row = await findQuestion(db, idParam(request));
    if (!row) throw new AppError("NOT_FOUND");
    return reply.code(201).send(await insert(toInput(row.question), me));
  });
};

// src/http/results.ts
import { asc as asc4, eq as eq11 } from "drizzle-orm";

// src/game/team-scoring.ts
function teamTotals(teams, players, totals) {
  return Object.fromEntries(
    teams.map((team2) => [
      team2.id,
      players.filter((player2) => player2.teamId === team2.id).reduce((sum, player2) => sum + (totals[player2.id] ?? 0), totals[team2.id] ?? 0)
    ])
  );
}

// src/game/scoring.ts
function rank(rows) {
  const sorted = [...rows].sort((a, b) => b.score - a.score);
  return sorted.map((row) => ({
    ...row,
    rank: sorted.findIndex((other) => other.score === row.score) + 1
  }));
}
function rankPlayers(state) {
  return rank(
    state.players.map((player2) => ({
      id: player2.id,
      name: player2.nickname,
      color: null,
      score: state.totals[player2.id] ?? 0
    }))
  );
}
function rankTeams(state) {
  const totals = teamTotals(state.teams, state.players, state.totals);
  return rank(
    state.teams.map(({ id: id3, name, color }) => ({ id: id3, name, color, score: totals[id3] ?? 0 }))
  );
}
function ranking(state) {
  return state.settings.team_mode ? rankTeams(state) : rankPlayers(state);
}
function podiumSteps(rows) {
  return [3, 2, 1].map((place) => ({ rank: place, rows: rows.filter((row) => row.rank === place) })).filter((step) => step.rows.length > 0);
}

// src/http/results.ts
var resultRoutes = (app, { db, guards, rooms }) => {
  app.get("/sessions/:id/results", async (request) => {
    const me = await guards.host(request);
    const id3 = idParam(request);
    const [session] = await db.select().from(gameSession).where(eq11(gameSession.id, id3));
    if (!session || session.hostId !== me.id && me.role !== "owner") {
      throw new AppError("NOT_FOUND");
    }
    const state = session.status === "finished" ? await rooms.state(id3) : void 0;
    if (!state) throw new AppError("NOT_VALID_NOW");
    const [players, teams, buzzes, answers, scores] = await Promise.all([
      db.select().from(player).where(eq11(player.sessionId, id3)),
      db.select().from(team).where(eq11(team.sessionId, id3)),
      db.select({ row: buzz }).from(buzz).innerJoin(round, eq11(round.id, buzz.roundId)).where(eq11(round.sessionId, id3)).orderBy(asc4(buzz.opening), asc4(buzz.adjustedAt)),
      db.select({ row: answer }).from(answer).innerJoin(round, eq11(round.id, answer.roundId)).where(eq11(round.sessionId, id3)).orderBy(asc4(answer.receivedAt)),
      db.select().from(scoreEntry).where(eq11(scoreEntry.sessionId, id3)).orderBy(asc4(scoreEntry.createdAt))
    ]);
    const names = new Map([
      ...players.map((row) => [row.id, row.nickname]),
      ...teams.map((row) => [row.id, row.name])
    ]);
    const name = (target) => names.get(target ?? "") ?? "";
    return {
      id: id3,
      title: session.title,
      finishedAt: session.finishedAt?.toISOString() ?? null,
      endReason: session.endReason,
      teamMode: session.settings.team_mode,
      ranking: ranking(state),
      players: rankPlayers(state),
      rounds: state.rounds.filter((item) => item.openedAt !== null || item.outcome !== null).map((item) => ({
        number: item.position,
        text: item.snapshot.text,
        type: item.snapshot.type,
        choices: item.snapshot.choices,
        outcome: item.outcome,
        buzzes: buzzes.filter(({ row }) => row.roundId === item.id).map(({ row }) => ({
          name: name(row.playerId),
          opening: row.opening,
          result: row.result,
          verdict: row.verdict
        })),
        answers: answers.filter(({ row }) => row.roundId === item.id).map(({ row }) => ({
          name: name(row.playerId),
          value: item.snapshot.choices.find((choice) => choice.id === row.value)?.text ?? row.value,
          isCorrect: row.isCorrect
        }))
      })),
      scores: scores.map((row) => ({
        name: name(row.playerId ?? row.teamId),
        points: row.points,
        reason: row.reason,
        at: row.createdAt.toISOString()
      }))
    };
  });
};

// src/http/rooms.ts
import { randomUUID as randomUUID2 } from "node:crypto";
import { z as z13 } from "zod";

// src/game/room-code.ts
import { randomInt } from "node:crypto";
function createRoomCode(isTaken) {
  for (; ; ) {
    const code = String(randomInt(1e6)).padStart(6, "0");
    if (!isTaken(code)) return code;
  }
}
function normalizeRoomCode(input) {
  const digits = input.replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 1632)).replace(/[\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) - 1776)).replace(/[\s-]/g, "");
  return /^[0-9]{6}$/.test(digits) ? digits : null;
}

// src/http/rooms.ts
var body = z13.strictObject({ nickname: z13.string().max(200), teamId: z13.uuid().optional() });
var roomRoutes = (app, { rooms, codeFailures }) => {
  const findRoom = (request) => {
    codeFailures.check(request.ip);
    const code = normalizeRoomCode(request.params.code);
    const room = code ? rooms.findByCode(code) : void 0;
    if (!room) {
      codeFailures.fail(request.ip);
      throw new AppError("ROOM_NOT_FOUND");
    }
    return room;
  };
  app.get("/rooms/:code", async (request) => {
    const { state } = findRoom(request);
    const { team_mode, team_choice } = state.settings;
    return {
      title: state.title,
      status: state.status,
      locked: state.locked,
      full: state.players.length >= MAX_PLAYERS,
      teams: team_mode && team_choice === "player" ? state.teams.map(({ id: id3, name, color }) => ({ id: id3, name, color })) : []
    };
  });
  app.post("/rooms/:code/players", async (request, reply) => {
    const room = findRoom(request);
    const { nickname, teamId } = parse(body, request.body);
    const joined = {
      sessionId: room.state.sessionId,
      playerId: randomUUID2(),
      token: createToken()
    };
    const result = await room.system({
      type: "player.join",
      data: {
        playerId: joined.playerId,
        nickname,
        teamId: teamId ?? null,
        tokenHash: hashToken(joined.token)
      }
    });
    if (!result.ok) {
      const aboutName = result.code === "NICKNAME_TAKEN" || result.code === "NICKNAME_INVALID";
      throw new AppError(result.code, aboutName ? { nickname: result.code } : void 0);
    }
    return reply.code(201).send(joined);
  });
};

// src/http/session-questions.ts
import { randomUUID as randomUUID3 } from "node:crypto";
import { and as and9, eq as eq12 } from "drizzle-orm";
import { z as z14 } from "zod";
var body2 = z14.strictObject({
  /** Rounds already prepared keep their copy. Give their round ID instead of the question's. */
  questionIds: z14.array(z14.uuid()).max(MAX_SESSION_QUESTIONS)
});
var listOf = (item) => z14.string().transform((text5) => text5.split(",")).pipe(z14.array(item).min(1));
var randomQuery = z14.strictObject({
  count: z14.coerce.number().int().min(1).max(MAX_SESSION_QUESTIONS),
  types: listOf(z14.enum(questionTypes)),
  difficulties: listOf(z14.enum(difficulties)),
  categories: listOf(z14.uuid()).optional(),
  language: z14.enum(languages).optional()
});
var sessionQuestionRoutes = (app, { db, config, guards, rooms }) => {
  app.get("/sessions/:id/random-questions", async (request) => {
    const me = await guards.host(request);
    const session = await findOwnSession(db, idParam(request), me.id);
    if (!session) throw new AppError("NOT_FOUND");
    const wanted = parse(randomQuery, request.query);
    return { questionIds: await randomQuestionIds(db, session.id, wanted) };
  });
  app.put("/sessions/:id/questions", async (request) => {
    const me = await guards.host(request);
    const session = await findOwnSession(db, idParam(request), me.id);
    if (!session) throw new AppError("NOT_FOUND");
    const { questionIds } = parse(body2, request.body);
    if (new Set(questionIds).size !== questionIds.length) {
      throw new AppError("INVALID", { questionIds: "INVALID" });
    }
    const before = await sessionRounds(db, session.id);
    const kept = new Map(before.map((row) => [row.id, row]));
    const chosen = await questionsInOrder(
      db,
      questionIds.filter((id3) => !kept.has(id3))
    );
    const added = new Map(chosen.map((row) => [row.question.id, row]));
    const rounds = questionIds.map((id3, index5) => {
      const old = kept.get(id3);
      const question2 = added.get(id3);
      if (!old && !question2) throw new AppError("INVALID", { questionIds: "INVALID" });
      return {
        id: old?.id ?? randomUUID3(),
        position: index5 + 1,
        questionId: old ? old.questionId : id3,
        snapshot: old?.snapshot ?? toSnapshot(question2)
      };
    });
    if (session.status === "draft") {
      await db.transaction(async (tx) => {
        const [draft] = await tx.select({ id: gameSession.id }).from(gameSession).where(and9(eq12(gameSession.id, session.id), eq12(gameSession.status, "draft"))).for("update");
        if (!draft) throw new AppError("NOT_VALID_NOW");
        await tx.delete(round).where(eq12(round.sessionId, session.id));
        if (rounds.length > 0) {
          await tx.insert(round).values(rounds.map((row) => ({ ...row, sessionId: session.id })));
        }
      });
    } else {
      const room = await rooms.get(session.id);
      if (!room || session.status === "finished") throw new AppError("NOT_VALID_NOW");
      accepted(await room.system({ type: "rounds.set", data: { rounds } }, { role: "host" }));
    }
    const media2 = before.flatMap(({ snapshot }) => snapshot.media?.id ?? []);
    await removeUnusedMedia(db, config.mediaDir, [...new Set(media2)]);
    return toSessionDetails(db, await findOwnSession(db, session.id, me.id));
  });
};

// src/http/sessions.ts
import { and as and10, eq as eq13 } from "drizzle-orm";
import { z as z15 } from "zod";
var title = z15.string().trim().min(1).max(80);
var sessionRoutes = (app, { db, config, guards, rooms }) => {
  const requireOwn = async (id3, me) => {
    const row = await findOwnSession(db, id3, me.id);
    if (!row) throw new AppError("NOT_FOUND");
    return row;
  };
  app.get("/sessions", async (request) => {
    const me = await guards.host(request);
    const { cursor, limit } = parse(z15.strictObject(pageQuery), request.query);
    const { id: id3, status, roomCode, createdAt: createdAt2, finishedAt } = gameSession;
    const rows = await db.select({ id: id3, title: gameSession.title, status, roomCode, createdAt: createdAt2, finishedAt }).from(gameSession).where(and10(eq13(gameSession.hostId, me.id), after(gameSession, cursor))).orderBy(...newestFirst(gameSession)).limit(limit + 1);
    return toPage(rows, limit, toSessionItem);
  });
  app.post("/sessions", async (request, reply) => {
    const me = await guards.host(request);
    const input = parse(z15.strictObject({ title }), request.body);
    const [row] = await db.insert(gameSession).values({ ...input, hostId: me.id, settings: defaultSettings }).returning();
    return reply.code(201).send(await toSessionDetails(db, row));
  });
  app.get("/sessions/:id", async (request) => {
    const me = await guards.host(request);
    return toSessionDetails(db, await requireOwn(idParam(request), me));
  });
  app.patch("/sessions/:id", async (request) => {
    const me = await guards.host(request);
    const row = await requireOwn(idParam(request), me);
    const input = parse(
      z15.strictObject({ title: title.optional(), settings: settingsUpdate.optional() }),
      request.body
    );
    if (row.status === "draft") {
      await db.update(gameSession).set({
        title: input.title ?? row.title,
        settings: { ...row.settings, ...input.settings }
      }).where(and10(eq13(gameSession.id, row.id), eq13(gameSession.status, "draft")));
    } else {
      const room = await rooms.get(row.id);
      if (!room) throw new AppError("NOT_FOUND");
      if (input.title) {
        accepted(await room.system({ type: "session.rename", data: { title: input.title } }));
      }
      if (input.settings) {
        const commandId = crypto.randomUUID();
        const command = { commandId, type: "settings.update", data: input.settings };
        accepted(await room.submit(command, { role: "host" }));
      }
    }
    return toSessionDetails(db, await requireOwn(row.id, me));
  });
  app.post("/sessions/:id/open", async (request) => {
    const me = await guards.host(request);
    const { id: id3 } = await requireOwn(idParam(request), me);
    const roomCode = await rooms.open(id3);
    if (!roomCode) throw new AppError("NOT_VALID_NOW");
    return { roomCode, joinUrl: `${config.publicOrigin}/join/${roomCode}` };
  });
  app.delete("/sessions/:id", async (request, reply) => {
    const me = await guards.host(request);
    const id3 = idParam(request);
    const [row] = me.role === "owner" ? await db.select().from(gameSession).where(eq13(gameSession.id, id3)) : [await requireOwn(id3, me)];
    if (!row) throw new AppError("NOT_FOUND");
    if (row.status !== "draft" && row.status !== "finished") throw new AppError("NOT_VALID_NOW");
    const media2 = (await sessionRounds(db, id3)).flatMap(({ snapshot }) => snapshot.media?.id ?? []);
    rooms.discard(id3);
    await db.delete(gameSession).where(eq13(gameSession.id, id3));
    await removeUnusedMedia(db, config.mediaDir, [...new Set(media2)]);
    return reply.code(204).send();
  });
};

// src/http/app.ts
var MAX_BODY_BYTES = 256 * 1024;
var VERSIONED = /-[A-Z0-9]{8}\.\w+$/;
function createApp(config, logStream) {
  return fastify({
    logger: { level: "info", base: null, ...logStream && { stream: logStream } },
    // Written below instead, without addresses, queries or contents.
    logController: new LogController({ disableRequestLogging: true }),
    bodyLimit: MAX_BODY_BYTES,
    // One proxy handles HTTPS. Its last entry is the only address that cannot be forged.
    trustProxy: config.behindProxy ? (_address, hop) => hop === 0 : false
  });
}
async function registerRoutes(app, services) {
  const { config, db, clock } = services;
  app.addHook("onResponse", async (request, reply) => {
    request.log.info(
      {
        method: request.method,
        route: request.routeOptions.url ?? "unknown",
        status: reply.statusCode,
        ms: Math.round(reply.elapsedTime)
      },
      "request"
    );
  });
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) return reply.code(error.status).send(error.body());
    if (error.statusCode === 413) return reply.code(413).send({ code: "TOO_LARGE" });
    if (error.statusCode && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ code: "INVALID" });
    }
    request.log.error({ kind: error.name, stack: stackOnly(error) }, "unexpected error");
    return reply.code(500).send({ code: "INTERNAL" });
  });
  await app.register(fastifyHelmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        "default-src": ["'self'"],
        "style-src": ["'self'", "'unsafe-inline'"],
        "img-src": ["'self'", "data:", "blob:"],
        "media-src": ["'self'", "blob:"],
        "object-src": ["'none'"],
        "base-uri": ["'self'"],
        "form-action": ["'self'"],
        "frame-ancestors": ["'none'"]
      }
    },
    strictTransportSecurity: config.behindProxy ? { maxAge: 31536e3 } : false
  });
  await app.register(fastifyCompress, { threshold: 1024 });
  await app.register(fastifyCookie);
  await app.register(fastifyMultipart, { limits: { files: 1, fields: 5, fieldSize: 1e3 } });
  app.addHook("onRequest", async (request) => {
    const reads = request.method === "GET" || request.method === "HEAD";
    if (!reads && request.headers.origin !== config.publicOrigin) throw new AppError("NOT_ALLOWED");
  });
  await app.register(fastifyStatic, {
    root: resolve2(config.webDir),
    cacheControl: false,
    setHeaders: (reply, path) => {
      void reply.header(
        "cache-control",
        VERSIONED.test(path) ? "public, max-age=31536000, immutable" : "no-cache"
      );
    }
  });
  app.setNotFoundHandler((request, reply) => {
    const isPage = request.method === "GET" && !request.url.startsWith("/api/") && (request.headers.accept ?? "").includes("text/html");
    if (isPage) return reply.sendFile("index.html");
    return reply.code(404).send({ code: "NOT_FOUND" });
  });
  const full = { ...services, guards: createGuards(db, clock) };
  await app.register(
    async (api) => {
      api.get("/health", async (_request, reply) => {
        try {
          await db.execute(sql9`select 1`);
          return { status: "ok" };
        } catch {
          return reply.code(503).send({ status: "unavailable" });
        }
      });
      for (const routes of [
        authRoutes,
        hostRoutes,
        categoryRoutes,
        questionTransferRoutes,
        questionRoutes,
        mediaRoutes,
        sessionRoutes,
        sessionQuestionRoutes,
        resultRoutes,
        adminSessionRoutes,
        roomRoutes
      ]) {
        routes(api, full);
      }
    },
    { prefix: "/api" }
  );
}
function stackOnly(error) {
  const lines = (error instanceof Error ? error.stack ?? "" : "").split("\n");
  return lines.map((line) => line.trim()).filter((line) => line.startsWith("at "));
}

// src/realtime/gateway.ts
import { Server } from "socket.io";
import { z as z16 } from "zod";

// src/game/timer.ts
var create = (seconds2) => ({
  durationMs: seconds2 * 1e3,
  remainingMs: seconds2 * 1e3,
  endsAt: null
});
var remaining = (timer, now) => timer.endsAt === null ? timer.remainingMs : Math.max(0, timer.endsAt - now);
var start = (timer, now) => timer.endsAt === null ? { ...timer, endsAt: now + timer.remainingMs } : timer;
var stop = (timer, now) => ({
  ...timer,
  remainingMs: remaining(timer, now),
  endsAt: null
});
var setRemaining = (timer, remainingMs, now) => ({
  ...timer,
  remainingMs,
  endsAt: timer.endsAt === null ? null : now + remainingMs
});

// src/game/state.ts
function createRound(round2) {
  return {
    ...round2,
    status: "pending",
    outcome: null,
    openedAt: null,
    closedAt: null,
    playNumber: null,
    opening: 0,
    shown: false,
    timer: create(round2.snapshot.durationSeconds),
    window: null,
    floor: null,
    buzzes: [],
    penalties: {},
    excluded: [],
    answers: [],
    mediaFailures: []
  };
}
function createState(input) {
  return {
    ...input,
    rounds: input.rounds.map(createRound),
    status: "draft",
    roomCode: null,
    locked: false,
    version: 0,
    sequence: 0,
    hostConnected: false,
    hostLostAt: null,
    startedAt: null,
    finishedAt: null,
    endReason: null,
    playCount: 0,
    currentRoundId: null,
    resumeTimer: false,
    teams: [],
    players: [],
    totals: {},
    entries: [],
    podium: null
  };
}
function cloneState(state) {
  const { rounds, ...rest } = state;
  return {
    ...structuredClone(rest),
    rounds: rounds.map((round2) => {
      if (round2.id !== state.currentRoundId) return { ...round2 };
      const { snapshot, ...live } = round2;
      return { ...structuredClone(live), snapshot };
    })
  };
}
function currentRound(state) {
  return state.rounds.find((round2) => round2.id === state.currentRoundId);
}
function findPlayer(state, playerId2) {
  return state.players.find((player2) => player2.id === playerId2);
}
var isPhoneAnswered = (round2) => round2.snapshot.type !== "buzzer";

// src/game/actions.ts
function nextRound(state) {
  const unplayed = state.rounds.filter(
    (round2) => round2.status === "pending" && round2.outcome === null
  );
  const position = currentRound(state)?.position ?? 0;
  return unplayed.find((round2) => round2.position > position) ?? unplayed[0];
}
function roundActions(round2) {
  const actions = [];
  const { status } = round2;
  const playing = status === "open" || status === "floor";
  if (!round2.shown && status !== "revealed") actions.push("show");
  if (status === "ready") actions.push("open", "timerReset");
  if (status === "floor") actions.push("correct", "relance");
  if (playing) {
    actions.push("close", "addTime", "timerReset");
    if (round2.timer.endsAt !== null) actions.push("timerPause");
    else if (round2.timer.remainingMs > 0) actions.push("timerResume");
  }
  if (status === "closed" && round2.outcome !== "correct") actions.push("addTime");
  if (playing || status === "closed") actions.push("reveal");
  return actions;
}
function validActions(state) {
  switch (state.status) {
    case "lobby":
      return state.players.length > 0 ? ["start"] : [];
    case "paused":
      return ["resume", "end"];
    case "finished": {
      const steps = podiumSteps(ranking(state)).length;
      return (state.podium?.step ?? steps) < steps ? ["podiumNext"] : [];
    }
    case "running": {
      const round2 = currentRound(state);
      return [
        "pause",
        "end",
        "addQuick",
        ...nextRound(state) ? ["next"] : [],
        ...round2 ? roundActions(round2) : []
      ];
    }
    default:
      return [];
  }
}

// src/game/buzzer.ts
var MAX_CORRECTION_MS = 150;
function windowEnd(input) {
  const { firstArrival, leaderAdjusted, otherDelays: otherDelays2 } = input;
  const latest = leaderAdjusted + Math.max(0, ...otherDelays2);
  return Math.max(firstArrival, Math.min(latest, firstArrival + MAX_CORRECTION_MS));
}
function pickWinner(buzzes) {
  return buzzes.reduce(
    (best, buzz2) => buzz2.adjustedAt < best.adjustedAt || buzz2.adjustedAt === best.adjustedAt && buzz2.receivedAt < best.receivedAt ? buzz2 : best
  );
}
function isEligible(round2, player2) {
  return round2.playNumber !== null && round2.playNumber >= player2.eligibleFrom;
}
function penaltyLeft(round2, playerId2, now) {
  const penalty = round2.penalties[playerId2];
  if (!penalty) return 0;
  return penalty.endsAt === null ? penalty.remainingMs : Math.max(0, penalty.endsAt - now);
}

// src/game/views.ts
function questionView(round2) {
  const { text: text5, language, type, choices, media: media2 } = round2.snapshot;
  return {
    text: text5,
    language,
    type,
    choices: choices.map((choice) => ({ id: choice.id, text: choice.text })),
    media: media2 && { url: `/api/media/${media2.name}`, kind: media2.kind, alt: media2.alt }
  };
}
function roundView(state, seesEverything) {
  const round2 = currentRound(state);
  if (!round2) return null;
  const holder = round2.floor && findPlayer(state, round2.floor.playerId);
  const { durationMs, remainingMs, endsAt } = round2.timer;
  return {
    id: round2.id,
    number: state.rounds.indexOf(round2) + 1,
    total: state.rounds.length,
    type: round2.snapshot.type,
    status: round2.status,
    outcome: round2.outcome,
    opening: round2.opening,
    timer: { durationMs, remainingMs, endsAt },
    floor: holder ? { playerId: holder.id, nickname: holder.nickname, teamId: holder.teamId } : null,
    question: seesEverything || round2.shown ? questionView(round2) : null,
    correctAnswer: seesEverything || round2.status === "revealed" ? round2.snapshot.correctAnswer : null
  };
}
function podiumView(state) {
  if (!state.podium) return null;
  const rows = ranking(state);
  const steps = podiumSteps(rows);
  const done = state.podium.step >= steps.length;
  return { revealed: steps.slice(0, state.podium.step), done, ranking: done ? rows : null };
}
function baseView(state, now) {
  return {
    sessionId: state.sessionId,
    version: state.version,
    serverTime: now,
    title: state.title,
    status: state.status,
    roomCode: state.roomCode,
    locked: state.locked,
    hostConnected: state.hostConnected,
    teamMode: state.settings.team_mode,
    teams: state.settings.team_mode ? state.teams.map(({ id: id3, name, color }) => ({ id: id3, name, color })) : [],
    sound: state.settings.sound,
    podium: podiumView(state)
  };
}
function sharedRanking(state) {
  return state.settings.ranking_visible && state.status !== "finished" ? ranking(state) : null;
}
function playerView(state, now, playerId2) {
  const player2 = findPlayer(state, playerId2);
  if (!player2) throw new Error("Unknown player");
  const round2 = currentRound(state);
  const rows = sharedRanking(state) ?? podiumView(state)?.ranking ?? null;
  const own = rows?.find(
    (row) => row.id === (state.settings.team_mode ? player2.teamId : player2.id)
  );
  const penaltyMs = round2 ? penaltyLeft(round2, playerId2, now) : 0;
  const answer2 = round2?.answers.find((candidate) => candidate.playerId === playerId2);
  return {
    ...baseView(state, now),
    role: "player",
    round: roundView(state, false),
    ranking: sharedRanking(state),
    canChooseTeam: state.status === "lobby" && state.settings.team_mode && state.settings.team_choice === "player",
    you: {
      id: player2.id,
      nickname: player2.nickname,
      teamId: player2.teamId,
      score: state.totals[playerId2] ?? 0,
      rank: own?.rank ?? null,
      of: state.settings.team_mode ? state.teams.length : state.players.length,
      eligible: !round2 || round2.playNumber === null || isEligible(round2, player2),
      excluded: round2?.excluded.includes(playerId2) ?? false,
      buzzed: round2?.buzzes.some(
        (buzz2) => buzz2.playerId === playerId2 && buzz2.opening === round2.opening
      ) ?? false,
      penalty: penaltyMs > 0 ? { remainingMs: penaltyMs, endsAt: round2.penalties[playerId2].endsAt } : null,
      answer: answer2?.value ?? null,
      answerCorrect: round2?.status === "revealed" ? answer2?.isCorrect ?? null : null
    }
  };
}
function displayView(state, now) {
  const round2 = currentRound(state);
  const phone = round2 && isPhoneAnswered(round2);
  const totals = {};
  if (phone && round2.status === "revealed" && round2.snapshot.type !== "typed") {
    for (const { value } of round2.answers) totals[value] = (totals[value] ?? 0) + 1;
  }
  return {
    ...baseView(state, now),
    role: "display",
    round: roundView(state, false),
    ranking: sharedRanking(state),
    players: state.players.map(({ id: id3, nickname, teamId }) => ({ id: id3, nickname, teamId })),
    answeredCount: phone ? round2.answers.length : null,
    answerTotals: Object.keys(totals).length > 0 ? totals : null
  };
}
function hostView(state, now, displays) {
  const round2 = currentRound(state);
  const name = (id3) => findPlayer(state, id3 ?? "")?.nickname ?? state.teams.find((team2) => team2.id === id3)?.name ?? "";
  const ranked = rankPlayers(state);
  return {
    ...baseView(state, now),
    role: "host",
    round: roundView(state, true),
    ranking: ranking(state),
    settings: { ...state.settings },
    players: ranked.map((row) => {
      const player2 = findPlayer(state, row.id);
      return {
        id: player2.id,
        nickname: player2.nickname,
        teamId: player2.teamId,
        connected: player2.connected,
        score: row.score,
        rank: row.rank
      };
    }),
    teamScores: state.settings.team_mode ? rankTeams(state) : [],
    displays,
    actions: validActions(state),
    nextRoundId: nextRound(state)?.id ?? null,
    rounds: state.rounds.map((item, index5) => ({
      id: item.id,
      number: index5 + 1,
      text: item.snapshot.text,
      type: item.snapshot.type,
      status: item.status,
      outcome: item.outcome
    })),
    notes: round2?.snapshot.hostNotes || null,
    points: round2?.snapshot.points ?? 0,
    deduction: round2?.snapshot.deduction ?? 0,
    scoringMode: round2?.snapshot.scoringMode ?? "fixed",
    shown: round2?.shown ?? false,
    buzzes: round2?.buzzes.filter((buzz2) => buzz2.opening === round2.opening && buzz2.result !== null).sort((a, b) => a.adjustedAt - b.adjustedAt).map((buzz2) => ({
      playerId: buzz2.playerId,
      nickname: name(buzz2.playerId),
      result: buzz2.result
    })) ?? [],
    answers: round2?.answers.map(({ id: id3, playerId: playerId2, value, isCorrect }) => ({
      id: id3,
      playerId: playerId2,
      nickname: name(playerId2),
      value,
      isCorrect
    })) ?? [],
    answeredCount: round2?.answers.length ?? 0,
    eligibleCount: round2 ? state.players.filter((player2) => round2.playNumber === null || isEligible(round2, player2)).length : 0,
    scoreChanges: state.entries.slice(-20).reverse().map((entry) => ({
      id: entry.id,
      name: name(entry.playerId ?? entry.teamId),
      points: entry.points,
      reason: entry.reason,
      undone: entry.undone
    })),
    mediaFailures: round2?.mediaFailures.length ?? 0,
    finalRanking: state.status === "finished" ? ranking(state) : null
  };
}

// src/realtime/displays.ts
function admitDisplay(rooms, failures, address, codeInput) {
  failures.check(address);
  const code = normalizeRoomCode(codeInput);
  const room = code ? rooms.findForDisplay(code) : void 0;
  if (!room) {
    failures.fail(address);
    throw new AppError("ROOM_NOT_FOUND");
  }
  if (room.displays.size >= MAX_DISPLAYS) throw new AppError("TOO_MANY_DISPLAYS");
  return room;
}

// src/realtime/latency.ts
var FIRST_PROBES = 5;
var INTERVAL_MS = 2e3;
var KEPT_RESULTS = 5;
var TIMEOUT_MS = 2e3;
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
var LatencyProbe = class {
  constructor(socket) {
    this.socket = socket;
    void this.run(FIRST_PROBES);
  }
  socket;
  results = [];
  timeout;
  stopped = false;
  /** Half of the round trip, or undefined until the first result. */
  get delayMs() {
    return this.results.length === 0 ? void 0 : median(this.results) / 2;
  }
  async run(count2) {
    for (let i = 0; i < count2 && !this.stopped; i += 1) await this.measure();
    if (this.stopped) return;
    this.timeout = setTimeout(() => void this.run(1), INTERVAL_MS);
  }
  async measure() {
    const sentAt = performance.now();
    try {
      await this.socket.timeout(TIMEOUT_MS).emitWithAck("probe");
      this.results.push(performance.now() - sentAt);
      if (this.results.length > KEPT_RESULTS) this.results.shift();
    } catch {
    }
  }
  stop() {
    this.stopped = true;
    clearTimeout(this.timeout);
  }
};

// src/realtime/gateway.ts
var CHECK_MS = 2500;
var REPLY_LIMIT_MS = 2500;
var COMBINE_MS = 250;
var BURST = 40;
var PER_SECOND = 20;
var authSchema = z16.discriminatedUnion("role", [
  z16.object({ role: z16.literal("host"), sessionId: z16.uuid() }),
  z16.object({ role: z16.literal("player"), sessionId: z16.uuid(), token: z16.string().min(1).max(200) }),
  z16.object({ role: z16.literal("display"), code: z16.string().max(40) })
]);
var Gateway = class {
  constructor(http, options) {
    this.options = options;
    const { config, rooms } = options;
    this.io = new Server(http, {
      pingInterval: CHECK_MS,
      pingTimeout: REPLY_LIMIT_MS,
      maxHttpBufferSize: MAX_COMMAND_BYTES,
      serveClient: false,
      allowRequest: (request, callback) => {
        const { origin } = request.headers;
        callback(null, origin === void 0 || origin === config.publicOrigin);
      }
    });
    this.io.use((socket, next) => {
      this.admit(socket).then(
        () => next(),
        (error) => {
          const code = error instanceof AppError ? error.code : "INTERNAL";
          next(Object.assign(new Error(code), { data: { code } }));
        }
      );
    });
    this.io.on("connection", (socket) => this.connect(socket));
    rooms.onChange((room, moments, when) => this.changed(room, moments, when));
    rooms.onDiscard((sessionId2) => {
      for (const { socket, member } of this.members(sessionId2)) {
        if (member.role === "player") socket.emit("session.removed");
        socket.disconnect(true);
      }
    });
  }
  options;
  io;
  connections = /* @__PURE__ */ new Map();
  pending = /* @__PURE__ */ new Map();
  members(sessionId2) {
    return [...this.connections.get(sessionId2)?.values() ?? []];
  }
  /** Decides who is connecting. Everything after this relies on `socket.data`. */
  async admit(socket) {
    const parsed = authSchema.safeParse(socket.handshake.auth);
    if (!parsed.success) throw new AppError("INVALID");
    const auth = parsed.data;
    const { rooms, codeFailures } = this.options;
    if (auth.role === "display") {
      const room2 = admitDisplay(rooms, codeFailures, this.address(socket), auth.code);
      room2.displays.add(socket.id);
      socket.once("disconnect", () => room2.displays.delete(socket.id));
      this.assign(socket, room2, { role: "display" });
      return;
    }
    if (auth.role === "host") {
      const login = await this.findHost(socket);
      if (!login) throw new AppError("NOT_SIGNED_IN");
      const room2 = await rooms.get(auth.sessionId);
      if (room2?.state.hostId !== login.id) throw new AppError("NOT_FOUND");
      this.assign(socket, room2, { role: "host", login });
      return;
    }
    const room = await rooms.get(auth.sessionId);
    const tokenHash = hashToken(auth.token);
    const player2 = room?.state.players.find((candidate) => candidate.tokenHash === tokenHash);
    if (!room || !player2) throw new AppError("NOT_FOUND");
    this.assign(socket, room, { role: "player", playerId: player2.id });
  }
  assign(socket, room, member) {
    socket.data = { room, member };
  }
  findHost(socket) {
    const { db, clock } = this.options;
    const cookies = (socket.handshake.headers.cookie ?? "").split(";");
    const cookie = cookies.map((item) => item.trim()).find((item) => item.startsWith(`${COOKIE}=`));
    return findLogin(db, cookie?.slice(COOKIE.length + 1), clock.now());
  }
  address(socket) {
    const forwarded = socket.handshake.headers["x-forwarded-for"];
    if (this.options.config.behindProxy && typeof forwarded === "string") {
      return forwarded.split(",").at(-1).trim();
    }
    return socket.handshake.address.replace(/^::ffff:/, "");
  }
  connect(socket) {
    const { room, member } = socket.data;
    const { sessionId: sessionId2 } = room.state;
    const gone = member.role === "player" && !room.state.players.some((player2) => player2.id === member.playerId);
    if (gone) {
      socket.emit("session.removed");
      socket.disconnect(true);
      return;
    }
    if (member.role === "player") this.replaceOlder(sessionId2, member.playerId);
    const peers = this.connections.get(sessionId2) ?? /* @__PURE__ */ new Map();
    peers.set(socket.id, { socket, member });
    this.connections.set(sessionId2, peers);
    let probe;
    if (member.role === "player") {
      probe = new LatencyProbe(socket);
      room.probes.set(member.playerId, probe);
      const { playerId: playerId2 } = member;
      void room.system({ type: "player.connected", data: { playerId: playerId2, connected: true } });
    } else if (member.role === "host" && !room.state.hostConnected) {
      void room.system({ type: "host.connected", data: { connected: true } });
    } else if (member.role === "display") {
      this.sendToHosts(room);
    }
    this.listen(socket, room, member);
    this.send(socket, room, member);
    socket.on("disconnect", () => {
      probe?.stop();
      peers.delete(socket.id);
      if (peers.size === 0) this.connections.delete(sessionId2);
      if (member.role === "display") this.sendToHosts(room);
      if (member.role === "player" && room.probes.get(member.playerId) === probe) {
        room.probes.delete(member.playerId);
        const { playerId: playerId2 } = member;
        void room.system({ type: "player.connected", data: { playerId: playerId2, connected: false } });
      }
      const hostLeft = member.role === "host" && !this.hasHost(sessionId2);
      if (hostLeft) void room.system({ type: "host.connected", data: { connected: false } });
    });
  }
  hasHost(sessionId2) {
    return this.members(sessionId2).some(({ member }) => member.role === "host");
  }
  replaceOlder(sessionId2, playerId2) {
    for (const { socket, member } of this.members(sessionId2)) {
      if (member.role !== "player" || member.playerId !== playerId2) continue;
      socket.emit("session.replaced");
      socket.disconnect(true);
    }
  }
  listen(socket, room, member) {
    const { clock } = this.options;
    const role = member.role;
    const actor = member.role === "player" ? { role: "player", playerId: member.playerId } : member.role === "display" ? { role: "display", displayId: socket.id } : { role: "host" };
    let allowance = BURST;
    let refilledAt = clock.now();
    socket.on("command", (message, acknowledge) => {
      const receivedAt = clock.now();
      const reply = (result) => {
        if (typeof acknowledge === "function") acknowledge(result);
      };
      allowance = Math.min(BURST, allowance + (receivedAt - refilledAt) / 1e3 * PER_SECOND);
      refilledAt = receivedAt;
      if (allowance < 1) return reply({ ok: false, code: "TOO_MANY_ATTEMPTS" });
      allowance -= 1;
      const parsed = parseCommand(role, message);
      if (!parsed.ok) return reply(parsed);
      void room.submit(parsed.command, actor, receivedAt).then(reply);
    });
    socket.on("sync", () => this.send(socket, room, member));
    socket.on("clock", (acknowledge) => {
      if (typeof acknowledge === "function") acknowledge(clock.now());
    });
  }
  send(socket, room, member) {
    const now = this.options.clock.now();
    const { state } = room;
    if (member.role === "host") socket.emit("state", hostView(state, now, room.displays.size));
    else if (member.role === "display") socket.emit("state", displayView(state, now));
    else if (state.players.some((player2) => player2.id === member.playerId)) {
      socket.emit("state", playerView(state, now, member.playerId));
    }
  }
  sendToHosts(room) {
    for (const { socket, member } of this.members(room.state.sessionId)) {
      if (member.role === "host") this.send(socket, room, member);
    }
  }
  changed(room, moments, when) {
    const { sessionId: sessionId2 } = room.state;
    if (when === "never") return;
    if (when === "now") {
      clearTimeout(this.pending.get(sessionId2));
      this.pending.delete(sessionId2);
      this.broadcast(room, moments);
    } else if (!this.pending.has(sessionId2)) {
      const timeout = setTimeout(() => {
        this.pending.delete(sessionId2);
        this.broadcast(room, []);
      }, COMBINE_MS);
      this.pending.set(sessionId2, timeout);
    }
  }
  broadcast(room, moments) {
    const { state } = room;
    const now = this.options.clock.now();
    const members = this.members(state.sessionId);
    const forDisplays = displayView(state, now);
    const forHosts = hostView(state, now, room.displays.size);
    const players = new Set(state.players.map((player2) => player2.id));
    for (const { socket, member } of members) {
      if (member.role === "player" && !players.has(member.playerId)) {
        socket.emit("session.removed");
        socket.disconnect(true);
        continue;
      }
      if (member.role === "host") socket.emit("state", forHosts);
      else if (member.role === "display") socket.emit("state", forDisplays);
      else socket.emit("state", playerView(state, now, member.playerId));
      for (const moment of moments) socket.emit("moment", moment);
    }
  }
  disconnectHosts(matches) {
    for (const room of this.connections.values()) {
      for (const { socket, member } of [...room.values()]) {
        if (member.role === "host" && matches(member.login)) socket.disconnect(true);
      }
    }
  }
  async close() {
    for (const timeout of this.pending.values()) clearTimeout(timeout);
    await this.io.close();
  }
};

// src/realtime/room-manager.ts
import { randomUUID as randomUUID4 } from "node:crypto";
import { eq as eq15 } from "drizzle-orm";

// src/db/queries/events.ts
import { and as and11, asc as asc5, desc as desc2, eq as eq14, inArray as inArray3, isNull as isNull4 } from "drizzle-orm";
var tables = { team, player, round, buzz, answer, scoreEntry };
function toSaved(state, savedAt) {
  return {
    ...state,
    savedAt,
    rounds: state.rounds.map(({ snapshot: _snapshot, ...live }) => {
      const old = live.id !== state.currentRoundId && live.status === "revealed";
      return old ? { ...live, answers: [] } : live;
    })
  };
}
var date = (time2) => time2 === null ? null : new Date(time2);
function sessionValues(state, savedAt) {
  const active = ["lobby", "running", "paused"].includes(state.status);
  return {
    title: state.title,
    status: state.status,
    roomCode: state.roomCode,
    locked: state.locked,
    settings: state.settings,
    liveState: active ? toSaved(state, savedAt) : null,
    stateVersion: state.version,
    hostLostAt: date(state.hostLostAt),
    startedAt: date(state.startedAt),
    finishedAt: date(state.finishedAt),
    endReason: state.endReason
  };
}
function rowQueries(tx, rows) {
  const queries = [];
  for (let index5 = 0; index5 < rows.length; index5 += 1) {
    const change = rows[index5];
    const table = tables[change.table];
    if (change.op === "insert") {
      const values = [change.values];
      for (; ; ) {
        const next = rows[index5 + 1];
        if (next?.op !== "insert" || next.table !== change.table) break;
        values.push(next.values);
        index5 += 1;
      }
      queries.push(tx.insert(table).values(values));
    } else if (change.op === "update") {
      queries.push(tx.update(table).set(change.values).where(eq14(table.id, change.id)));
    } else {
      queries.push(tx.delete(table).where(eq14(table.id, change.id)));
    }
  }
  return queries;
}
async function saveChanges(db, changes, state, now) {
  const { sessionId: sessionId2 } = state;
  await db.transaction(async (tx) => {
    await Promise.all([
      ...rowQueries(tx, changes.rows),
      tx.insert(gameEvent).values(changes.events.map((event) => ({ ...event, sessionId: sessionId2 }))),
      tx.update(gameSession).set(sessionValues(state, now)).where(eq14(gameSession.id, sessionId2))
    ]);
  });
}
async function saveOpened(db, state, now) {
  const updated = await db.update(gameSession).set(sessionValues(state, now)).where(and11(eq14(gameSession.id, state.sessionId), eq14(gameSession.status, "draft"))).returning({ id: gameSession.id });
  return updated.length === 1;
}
var activeSessions = (db) => db.select().from(gameSession).where(inArray3(gameSession.status, ["lobby", "running", "paused"]));
async function restoreState(db, row) {
  const { savedAt, rounds, ...saved } = row.liveState;
  const snapshots = new Map((await sessionRounds(db, row.id)).map((item) => [item.id, item]));
  const state = {
    ...saved,
    players: saved.players.map((item) => ({ ...item, connected: false })),
    rounds: rounds.map((live) => ({
      ...live,
      snapshot: snapshots.get(live.id).snapshot,
      // No winner had been announced, so everyone can simply buzz again.
      window: null,
      buzzes: live.buzzes.filter((item) => item.result !== null)
    }))
  };
  return { state, savedAt };
}
async function recentCommandIds(db, sessionId2) {
  const rows = await db.select({ commandId: gameEvent.commandId }).from(gameEvent).where(eq14(gameEvent.sessionId, sessionId2)).orderBy(desc2(gameEvent.sequence)).limit(500);
  return rows.map((row) => row.commandId);
}
async function finishedState(db, row) {
  const [players, teams, rounds, entries] = await Promise.all([
    db.select().from(player).where(and11(eq14(player.sessionId, row.id), isNull4(player.removedAt))).orderBy(asc5(player.createdAt)),
    db.select().from(team).where(eq14(team.sessionId, row.id)).orderBy(asc5(team.createdAt)),
    sessionRounds(db, row.id),
    db.select().from(scoreEntry).where(eq14(scoreEntry.sessionId, row.id)).orderBy(asc5(scoreEntry.createdAt))
  ]);
  const totals = {};
  for (const entry of entries) {
    const target = entry.playerId ?? entry.teamId;
    totals[target] = (totals[target] ?? 0) + entry.points;
  }
  const undone = new Set(entries.map((entry) => entry.reversesId));
  return {
    sessionId: row.id,
    hostId: row.hostId,
    title: row.title,
    status: row.status,
    roomCode: null,
    locked: row.locked,
    settings: row.settings,
    version: row.stateVersion,
    sequence: 0,
    hostConnected: false,
    hostLostAt: null,
    startedAt: row.startedAt?.getTime() ?? null,
    finishedAt: row.finishedAt?.getTime() ?? null,
    endReason: row.endReason,
    playCount: 0,
    currentRoundId: null,
    resumeTimer: false,
    teams: teams.map(({ id: id3, name, color }) => ({ id: id3, name, color })),
    players: players.map((item) => ({ ...item, connected: false })),
    rounds: rounds.map((item) => ({
      ...createRound(item),
      status: item.status,
      outcome: item.outcome,
      openedAt: item.openedAt?.getTime() ?? null,
      closedAt: item.closedAt?.getTime() ?? null
    })),
    totals,
    entries: entries.map((entry) => ({ ...entry, undone: undone.has(entry.id) })),
    podium: { step: 3 }
  };
}

// src/game/game-error.ts
var GameError = class extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
  code;
};
function refuse(code) {
  throw new GameError(code);
}

// src/game/answers.ts
function answerPoints(input) {
  if (input.scoringMode === "fixed") return input.points;
  const timeLeft = Math.min(1, input.remainingMs / input.durationMs);
  return Math.round(input.points * (0.5 + 0.5 * timeLeft));
}
function isCorrectChoice(question2, value) {
  return question2.type === "typed" ? null : question2.correctAnswer === value;
}

// src/game/commands/shared.ts
var KEPT_ENTRIES = 100;
function requireRound(state) {
  return currentRound(state) ?? refuse("NOT_VALID_NOW");
}
function addScore(state, context, entry) {
  if (entry.points === 0) return null;
  const full = {
    id: context.newId(),
    playerId: entry.playerId ?? null,
    teamId: entry.teamId ?? null,
    roundId: entry.roundId ?? null,
    points: entry.points,
    reason: entry.reason,
    reversesId: entry.reversesId ?? null,
    undone: false
  };
  const target = full.playerId ?? full.teamId;
  state.totals[target] = (state.totals[target] ?? 0) + full.points;
  state.entries = [...state.entries, full].slice(-KEPT_ENTRIES);
  const { undone: _undone, ...values } = full;
  context.save({
    table: "scoreEntry",
    op: "insert",
    values: { ...values, sessionId: state.sessionId }
  });
  return full.id;
}
function undoScore(state, context, entry) {
  entry.undone = true;
  addScore(state, context, {
    playerId: entry.playerId,
    teamId: entry.teamId,
    roundId: entry.roundId,
    points: -entry.points,
    reason: "undo",
    reversesId: entry.id
  });
}
function saveBuzz(context, round2, buzz2) {
  context.save({
    table: "buzz",
    op: "insert",
    values: {
      id: buzz2.id,
      roundId: round2.id,
      playerId: buzz2.playerId,
      opening: buzz2.opening,
      receivedAt: new Date(buzz2.receivedAt),
      delayMs: buzz2.delayMs,
      adjustedAt: new Date(buzz2.adjustedAt),
      result: buzz2.result,
      verdict: buzz2.verdict
    }
  });
}
function decideWindow(state, round2, context) {
  const { window } = round2;
  if (!window) return;
  const candidates = round2.buzzes.filter((buzz2) => buzz2.result === null);
  round2.window = null;
  const winner = pickWinner(candidates);
  for (const buzz2 of candidates) {
    buzz2.result = buzz2 === winner ? "won" : "lost";
    saveBuzz(context, round2, buzz2);
  }
  round2.status = "floor";
  round2.floor = { playerId: winner.playerId };
  if (state.settings.timer_on_buzz === "pause") {
    round2.timer = stop(round2.timer, window.firstArrival);
  } else if (remaining(round2.timer, context.now) === 0) {
    round2.timer = stop(round2.timer, context.now);
  }
  context.moment({ type: "floor_won" });
}
function closeRound(round2, context) {
  round2.status = "closed";
  round2.outcome ??= "unanswered";
  round2.closedAt = context.now;
  round2.floor = null;
  round2.window = null;
  round2.timer = stop(round2.timer, context.now);
}
function scoreAnswer(state, round2, answer2, context) {
  if (answer2.isCorrect === null) return;
  const { points: points2, scoringMode, deduction } = round2.snapshot;
  answer2.entryId = addScore(state, context, {
    playerId: answer2.playerId,
    roundId: round2.id,
    points: answer2.isCorrect ? answerPoints({
      points: points2,
      scoringMode,
      remainingMs: answer2.remainingMs,
      durationMs: round2.timer.durationMs
    }) : -deduction,
    reason: answer2.isCorrect ? "correct" : "incorrect"
  });
}
function revealRound(state, round2, context) {
  if (round2.status !== "closed") closeRound(round2, context);
  round2.status = "revealed";
  round2.shown = true;
  if (!isPhoneAnswered(round2)) return;
  for (const answer2 of round2.answers) scoreAnswer(state, round2, answer2, context);
  if (round2.answers.some((answer2) => answer2.isCorrect)) {
    round2.outcome = "correct";
    context.moment({ type: "correct" });
  }
}
function reopenRound(round2, context) {
  round2.opening += 1;
  round2.status = "open";
  round2.outcome = null;
  round2.closedAt = null;
  round2.floor = null;
  round2.timer = start(round2.timer, context.now);
}
function addPenalty(round2, playerId2, context) {
  const remainingMs = PENALTY_SECONDS * 1e3;
  round2.penalties[playerId2] = { remainingMs, endsAt: context.now + remainingMs };
}
function pauseGame(state, context) {
  state.status = "paused";
  const round2 = currentRound(state);
  if (!round2) return;
  decideWindow(state, round2, context);
  state.resumeTimer = round2.timer.endsAt !== null;
  round2.timer = stop(round2.timer, context.now);
  for (const penalty of Object.values(round2.penalties)) {
    if (penalty.endsAt === null) continue;
    penalty.remainingMs = Math.max(0, penalty.endsAt - context.now);
    penalty.endsAt = null;
  }
}
function resumeGame(state, context) {
  state.status = "running";
  const round2 = currentRound(state);
  if (!round2) return;
  if (state.resumeTimer) round2.timer = start(round2.timer, context.now);
  state.resumeTimer = false;
  for (const penalty of Object.values(round2.penalties)) {
    penalty.endsAt ??= context.now + penalty.remainingMs;
  }
}
function finishGame(state, reason, context) {
  const round2 = currentRound(state);
  if (round2 && (round2.status === "open" || round2.status === "floor")) {
    decideWindow(state, round2, context);
    closeRound(round2, context);
  }
  state.status = "finished";
  state.roomCode = null;
  state.finishedAt = context.now;
  state.endReason = reason;
  state.hostLostAt = null;
  state.podium = { step: 0 };
}

// src/game/commands/answers.ts
var answerCommands = {
  "answer.submit": {
    during: ["lobby", "running", "paused"],
    run(state, { roundId: roundId2, value }, context) {
      if (context.actor.role !== "player") refuse("NOT_ALLOWED");
      const { playerId: playerId2 } = context.actor;
      const round2 = currentRound(state);
      const player2 = findPlayer(state, playerId2) ?? refuse("NOT_ELIGIBLE");
      if (state.status !== "running" || round2?.id !== roundId2 || !isPhoneAnswered(round2)) {
        refuse("NOT_OPEN");
      }
      if (round2.answers.some((answer3) => answer3.playerId === playerId2)) refuse("ALREADY_ANSWERED");
      const remainingMs = remaining(round2.timer, context.now);
      if (round2.status !== "open" || remainingMs === 0) refuse("NOT_OPEN");
      if (!isEligible(round2, player2)) refuse("NOT_ELIGIBLE");
      const { type, choices } = round2.snapshot;
      const known = type === "typed" || type === "true_false" && (value === "true" || value === "false") || choices.some((choice) => choice.id === value);
      if (!known) refuse("INVALID");
      const answer2 = {
        id: context.newId(),
        playerId: playerId2,
        value,
        receivedAt: context.now,
        remainingMs,
        isCorrect: isCorrectChoice(round2.snapshot, value),
        overridden: false,
        entryId: null
      };
      round2.answers.push(answer2);
      context.save({
        table: "answer",
        op: "insert",
        values: {
          id: answer2.id,
          roundId: roundId2,
          playerId: playerId2,
          value,
          receivedAt: new Date(answer2.receivedAt),
          isCorrect: answer2.isCorrect
        }
      });
      const waiting = state.players.some(
        (other) => other.connected && isEligible(round2, other) && !round2.answers.some((given) => given.playerId === other.id)
      );
      if (waiting) context.announce("soon");
      else closeRound(round2, context);
    }
  },
  "answer.judge": {
    during: ["running"],
    run(state, { roundId: roundId2, answerIds, isCorrect }, context) {
      const round2 = requireRound(state);
      if (round2.id !== roundId2) refuse("STALE_STATE");
      for (const id3 of answerIds) {
        const answer2 = round2.answers.find((candidate) => candidate.id === id3) ?? refuse("NOT_FOUND");
        if (answer2.isCorrect === isCorrect) continue;
        answer2.overridden = answer2.isCorrect !== null;
        answer2.isCorrect = isCorrect;
        const values = { isCorrect, overridden: answer2.overridden };
        context.save({ table: "answer", op: "update", id: id3, values });
        if (round2.status !== "revealed") continue;
        const previous = state.entries.find((entry) => entry.id === answer2.entryId);
        if (previous && !previous.undone) undoScore(state, context, previous);
        scoreAnswer(state, round2, answer2, context);
      }
      if (round2.status === "revealed") {
        round2.outcome = round2.answers.some((answer2) => answer2.isCorrect) ? "correct" : "unanswered";
      }
    }
  }
};

// src/game/commands/floor.ts
var delayOf = (context, playerId2) => Math.min(context.delays[playerId2] ?? 0, MAX_CORRECTION_MS);
function otherDelays(state, round2, context) {
  return state.players.filter(
    (player2) => player2.connected && isEligible(round2, player2) && !round2.excluded.includes(player2.id) && penaltyLeft(round2, player2.id, context.now) < MAX_CORRECTION_MS && !round2.buzzes.some((buzz2) => buzz2.playerId === player2.id && buzz2.opening === round2.opening)
  ).map((player2) => delayOf(context, player2.id));
}
function setVerdict(round2, verdict, context) {
  if (round2.status !== "floor") refuse("NOT_VALID_NOW");
  const buzz2 = round2.buzzes.find(
    (candidate) => candidate.opening === round2.opening && candidate.result === "won"
  );
  buzz2.verdict = verdict;
  context.save({ table: "buzz", op: "update", id: buzz2.id, values: { verdict } });
  return buzz2.playerId;
}
var floorCommands = {
  buzz: {
    during: ["lobby", "running", "paused"],
    run(state, data, context) {
      if (context.actor.role !== "player") refuse("NOT_ALLOWED");
      const { playerId: playerId2 } = context.actor;
      const round2 = currentRound(state);
      const player2 = findPlayer(state, playerId2) ?? refuse("NOT_ELIGIBLE");
      if (state.status !== "running" || !round2 || round2.id !== data.roundId || isPhoneAnswered(round2) || round2.status !== "open" && round2.status !== "floor") {
        refuse("NOT_OPEN");
      }
      if (data.opening !== round2.opening) refuse("STALE_OPENING");
      if (!isEligible(round2, player2)) refuse("NOT_ELIGIBLE");
      if (round2.excluded.includes(playerId2)) refuse("EXCLUDED");
      if (penaltyLeft(round2, playerId2, context.now) > 0) refuse("PENALTY");
      const repeated = round2.buzzes.some(
        (buzz3) => buzz3.playerId === playerId2 && buzz3.opening === round2.opening
      );
      if (repeated) {
        context.skipHistory();
        context.announce("never");
        return;
      }
      const delayMs = delayOf(context, playerId2);
      const buzz2 = {
        id: context.newId(),
        playerId: playerId2,
        opening: round2.opening,
        receivedAt: context.now,
        delayMs,
        adjustedAt: context.now - delayMs,
        result: null,
        verdict: null
      };
      if (round2.status === "floor") {
        buzz2.result = "rejected";
        round2.buzzes.push(buzz2);
        saveBuzz(context, round2, buzz2);
        context.announce("soon");
        return;
      }
      if (remaining(round2.timer, context.now) === 0) refuse("NOT_OPEN");
      round2.buzzes.push(buzz2);
      const candidates = round2.buzzes.filter((candidate) => candidate.result === null);
      const firstArrival = round2.window?.firstArrival ?? context.now;
      const closesAt = windowEnd({
        firstArrival,
        leaderAdjusted: Math.min(...candidates.map((candidate) => candidate.adjustedAt)),
        otherDelays: otherDelays(state, round2, context)
      });
      round2.window = { firstArrival, closesAt };
      if (closesAt <= context.now) {
        decideWindow(state, round2, context);
      } else {
        context.skipHistory();
        context.announce("never");
      }
    }
  },
  "buzz.decide": {
    during: ["running"],
    run(state, { roundId: roundId2, opening }, context) {
      const round2 = currentRound(state);
      if (round2?.id !== roundId2 || round2.opening !== opening || !round2.window) {
        refuse("NOT_VALID_NOW");
      }
      if (round2.window.closesAt > context.now) refuse("NOT_VALID_NOW");
      decideWindow(state, round2, context);
    }
  },
  "penalty.ended": {
    during: ["running"],
    run(state, { roundId: roundId2 }, context) {
      const round2 = currentRound(state);
      if (round2?.id !== roundId2) refuse("NOT_VALID_NOW");
      for (const playerId2 of Object.keys(round2.penalties)) {
        if (penaltyLeft(round2, playerId2, context.now) === 0) delete round2.penalties[playerId2];
      }
      context.skipHistory();
    }
  },
  "floor.correct": {
    during: ["running"],
    run(state, data, context) {
      const round2 = requireRound(state);
      const playerId2 = setVerdict(round2, "correct", context);
      addScore(state, context, {
        playerId: playerId2,
        roundId: round2.id,
        points: data.points ?? round2.snapshot.points,
        reason: "correct"
      });
      round2.outcome = "correct";
      closeRound(round2, context);
      context.moment({ type: "correct" });
    }
  },
  "floor.relance": {
    during: ["running"],
    run(state, { rule, addSeconds }, context) {
      const round2 = requireRound(state);
      const left = remaining(round2.timer, context.now) + (addSeconds ?? 0) * 1e3;
      if (left === 0) refuse("NEEDS_TIME");
      const playerId2 = setVerdict(round2, "incorrect", context);
      addScore(state, context, {
        playerId: playerId2,
        roundId: round2.id,
        points: -round2.snapshot.deduction,
        reason: "incorrect"
      });
      if (rule === "penalty") addPenalty(round2, playerId2, context);
      if (rule === "exclude") round2.excluded.push(playerId2);
      round2.timer = setRemaining(round2.timer, left, context.now);
      reopenRound(round2, context);
      context.moment({ type: "relance" });
    }
  }
};

// src/game/nickname.ts
var JOINERS = "\u200C\u200D";
var segmenter = new Intl.Segmenter();
function cleanNickname(input) {
  const name = input.normalize("NFC").replace(/\s+/gu, " ").replace(new RegExp(`(?![${JOINERS}])[\\p{Cc}\\p{Cf}\\p{Co}\\p{Cs}]`, "gu"), "").trim();
  const length = [...segmenter.segment(name)].length;
  const visible = name.replace(new RegExp(`[${JOINERS}\\s]`, "gu"), "");
  if (visible === "" || length > NICKNAME_MAX || name.length > NICKNAME_MAX * 12) {
    refuse("NICKNAME_INVALID");
  }
  return name;
}
function nicknameKey(name) {
  return name.normalize("NFKC").toLowerCase().replace(/[\p{Cf}\s]/gu, "");
}

// src/game/commands/lobby.ts
var ACTIVE = ["lobby", "running", "paused"];
function requirePlayer(state, playerId2) {
  return findPlayer(state, playerId2) ?? refuse("NOT_FOUND");
}
function checkNickname(state, input, exceptId) {
  const nickname = cleanNickname(input);
  const key = nicknameKey(nickname);
  if (state.players.some((player2) => player2.id !== exceptId && player2.nicknameKey === key)) {
    refuse("NICKNAME_TAKEN");
  }
  return { nickname, nicknameKey: key };
}
var lobbyCommands = {
  "game.start": {
    during: ["lobby"],
    run(state, _data, context) {
      if (state.players.length === 0) refuse("NO_PLAYERS");
      state.status = "running";
      state.startedAt = context.now;
      const [first] = state.rounds;
      if (first) {
        first.status = "ready";
        state.currentRoundId = first.id;
      }
    }
  },
  "game.pause": { during: ["running"], run: (state, _data, context) => pauseGame(state, context) },
  "game.resume": { during: ["paused"], run: (state, _data, context) => resumeGame(state, context) },
  "game.end": {
    during: ["running", "paused"],
    run: (state, _data, context) => finishGame(state, "host", context)
  },
  "game.forceEnd": {
    during: ACTIVE,
    run: (state, _data, context) => finishGame(state, "owner", context)
  },
  "room.setLocked": {
    during: ACTIVE,
    run(state, { locked }) {
      state.locked = locked;
    }
  },
  "player.join": {
    during: ACTIVE,
    run(state, data, context) {
      if (state.locked) refuse("ROOM_LOCKED");
      if (state.players.length >= MAX_PLAYERS) refuse("ROOM_FULL");
      const names = checkNickname(state, data.nickname);
      const { team_mode, team_choice } = state.settings;
      const mayChoose = team_mode && team_choice === "player";
      const team2 = state.teams.find((candidate) => candidate.id === data.teamId);
      const player2 = {
        id: data.playerId,
        ...names,
        teamId: mayChoose && team2?.id || null,
        tokenHash: data.tokenHash,
        eligibleFrom: state.playCount + 1,
        connected: false
      };
      state.players.push(player2);
      const { connected: _connected, ...values } = player2;
      context.save({
        table: "player",
        op: "insert",
        values: { ...values, sessionId: state.sessionId }
      });
      context.announce("soon");
    }
  },
  "player.connected": {
    during: [...ACTIVE, "finished"],
    run(state, { playerId: playerId2, connected }, context) {
      requirePlayer(state, playerId2).connected = connected;
      context.skipHistory();
      context.announce("soon");
    }
  },
  "player.rename": {
    during: ACTIVE,
    run(state, { playerId: playerId2, nickname }, context) {
      const player2 = requirePlayer(state, playerId2);
      const names = checkNickname(state, nickname, playerId2);
      Object.assign(player2, names);
      context.save({ table: "player", op: "update", id: playerId2, values: names });
    }
  },
  "player.remove": {
    during: ACTIVE,
    run(state, { playerId: playerId2 }, context) {
      requirePlayer(state, playerId2);
      state.players = state.players.filter((player2) => player2.id !== playerId2);
      context.save({
        table: "player",
        op: "update",
        id: playerId2,
        values: { removedAt: new Date(context.now) }
      });
      const round2 = currentRound(state);
      if (!round2) return;
      round2.buzzes = round2.buzzes.filter(
        (buzz2) => buzz2.playerId !== playerId2 || buzz2.result !== null
      );
      if (round2.window && round2.buzzes.every((buzz2) => buzz2.result !== null)) round2.window = null;
      if (round2.floor?.playerId === playerId2) {
        const { resumeTimer } = state;
        if (remaining(round2.timer, context.now) === 0) closeRound(round2, context);
        else reopenRound(round2, context);
        if (state.status === "paused") {
          round2.timer = stop(round2.timer, context.now);
          state.resumeTimer = resumeTimer || round2.status === "open";
        }
      }
    }
  },
  "host.connected": {
    during: ACTIVE,
    run(state, { connected }, context) {
      state.hostConnected = connected;
      state.hostLostAt = connected ? null : context.now;
      if (!connected && state.status === "running") pauseGame(state, context);
    }
  },
  "host.timeout": {
    during: ["lobby", "paused"],
    run(state, _data, context) {
      if (state.hostConnected || state.hostLostAt === null) refuse("NOT_VALID_NOW");
      if (state.status === "paused") {
        finishGame(state, "host_timeout", context);
        return;
      }
      state.status = "draft";
      state.roomCode = null;
      state.hostLostAt = null;
      for (const { id: id3 } of state.players) context.save({ table: "player", op: "delete", id: id3 });
      state.players = [];
      state.totals = {};
      state.entries = [];
    }
  },
  "rounds.set": {
    during: ["lobby"],
    run(state, { rounds }, context) {
      for (const { id: id3 } of state.rounds) context.save({ table: "round", op: "delete", id: id3 });
      state.rounds = rounds.map(createRound);
      for (const values of rounds) {
        context.save({
          table: "round",
          op: "insert",
          values: { ...values, sessionId: state.sessionId }
        });
      }
    }
  },
  "session.rename": {
    during: ACTIVE,
    run(state, { title: title2 }) {
      state.title = title2;
    }
  }
};

// src/game/commands/media.ts
var mediaCommands = {
  "media.failed": {
    during: ["lobby", "running", "paused", "finished"],
    run(state, { roundId: roundId2 }, context) {
      context.skipHistory();
      context.announce("soon");
      const { actor } = context;
      const round2 = currentRound(state);
      if (round2?.id !== roundId2 || !round2.snapshot.media) return;
      const screen = actor.role === "player" ? actor.playerId : actor.role === "display" ? actor.displayId : null;
      if (screen && !round2.mediaFailures.includes(screen)) round2.mediaFailures.push(screen);
    }
  }
};

// src/game/commands/rounds.ts
var RUNNING = ["running"];
function leaveRound(state, context) {
  const round2 = currentRound(state);
  if (!round2) return;
  decideWindow(state, round2, context);
  if (round2.status === "ready") {
    round2.status = "pending";
    round2.outcome = "skipped";
  } else if (round2.status === "open" || round2.status === "floor") {
    round2.outcome = "skipped";
    closeRound(round2, context);
  }
}
function enterRound(state, round2) {
  state.currentRoundId = round2.id;
  if (round2.status === "pending") {
    round2.status = "ready";
    round2.outcome = null;
  }
}
function requireTimed(state) {
  const round2 = requireRound(state);
  if (!["ready", "open", "floor"].includes(round2.status) || round2.window) refuse("NOT_VALID_NOW");
  return round2;
}
var roundCommands = {
  "round.addQuick": {
    during: RUNNING,
    run(state, data, context) {
      const round2 = createRound({
        id: context.newId(),
        position: Math.max(0, ...state.rounds.map((other) => other.position)) + 1,
        questionId: null,
        snapshot: {
          text: data.text ?? "",
          language: null,
          type: "buzzer",
          choices: [],
          correctAnswer: "",
          hostNotes: "",
          media: null,
          durationSeconds: data.durationSeconds ?? 30,
          points: data.points ?? 10,
          deduction: 0,
          scoringMode: "fixed"
        }
      });
      leaveRound(state, context);
      state.rounds.push(round2);
      enterRound(state, round2);
      const { id: id3, position, questionId, snapshot, status } = round2;
      context.save({
        table: "round",
        op: "insert",
        values: { id: id3, position, questionId, snapshot, status, sessionId: state.sessionId }
      });
    }
  },
  "round.goTo": {
    during: RUNNING,
    run(state, { roundId: roundId2, from }, context) {
      if (state.currentRoundId !== from) refuse("STALE_STATE");
      if (roundId2 === from) refuse("NOT_VALID_NOW");
      const target = state.rounds.find((round2) => round2.id === roundId2) ?? refuse("NOT_FOUND");
      leaveRound(state, context);
      enterRound(state, target);
    }
  },
  "round.show": {
    during: RUNNING,
    run(state) {
      requireRound(state).shown = true;
    }
  },
  "round.open": {
    during: RUNNING,
    run(state, _data, context) {
      const round2 = requireRound(state);
      if (round2.status !== "ready") refuse("NOT_VALID_NOW");
      state.playCount += 1;
      round2.playNumber = state.playCount;
      round2.openedAt = context.now;
      if (isPhoneAnswered(round2)) round2.shown = true;
      reopenRound(round2, context);
    }
  },
  "round.close": {
    during: RUNNING,
    run(state, _data, context) {
      const round2 = requireRound(state);
      if (round2.window) refuse("STALE_STATE");
      if (round2.status !== "open" && round2.status !== "floor") refuse("NOT_VALID_NOW");
      closeRound(round2, context);
    }
  },
  "round.reveal": {
    during: RUNNING,
    run(state, _data, context) {
      const round2 = requireRound(state);
      if (round2.window) refuse("STALE_STATE");
      if (!["open", "floor", "closed"].includes(round2.status)) refuse("NOT_VALID_NOW");
      revealRound(state, round2, context);
    }
  },
  "timer.pause": {
    during: RUNNING,
    run(state, _data, context) {
      const round2 = requireTimed(state);
      if (round2.timer.endsAt === null) refuse("NOT_VALID_NOW");
      round2.timer = stop(round2.timer, context.now);
    }
  },
  "timer.resume": {
    during: RUNNING,
    run(state, _data, context) {
      const round2 = requireTimed(state);
      if (round2.status === "ready" || round2.timer.endsAt !== null) refuse("NOT_VALID_NOW");
      if (round2.timer.remainingMs === 0) refuse("NEEDS_TIME");
      round2.timer = start(round2.timer, context.now);
    }
  },
  "timer.reset": {
    during: RUNNING,
    run(state, _data, context) {
      const round2 = requireTimed(state);
      round2.timer = setRemaining(round2.timer, round2.timer.durationMs, context.now);
    }
  },
  "timer.set": {
    during: RUNNING,
    run(state, { seconds: seconds2 }, context) {
      const round2 = requireTimed(state);
      round2.timer = round2.status === "ready" ? create(seconds2) : setRemaining(round2.timer, seconds2 * 1e3, context.now);
    }
  },
  "timer.add": {
    during: RUNNING,
    run(state, { seconds: seconds2 }, context) {
      const round2 = requireRound(state);
      const total = remaining(round2.timer, context.now) + seconds2 * 1e3;
      if (round2.status === "closed" && round2.outcome !== "correct") {
        round2.timer = setRemaining(round2.timer, total, context.now);
        reopenRound(round2, context);
        return;
      }
      requireTimed(state);
      round2.timer = setRemaining(round2.timer, total, context.now);
    }
  },
  "timer.expired": {
    during: RUNNING,
    run(state, { roundId: roundId2 }, context) {
      const round2 = currentRound(state);
      const { endsAt } = round2?.timer ?? { endsAt: null };
      if (round2?.id !== roundId2 || endsAt === null || endsAt > context.now) {
        refuse("NOT_VALID_NOW");
      }
      if (round2.window) {
        context.skipHistory();
        context.announce("never");
      } else if (round2.status === "floor") {
        round2.timer = stop(round2.timer, context.now);
      } else if (state.settings.on_expiry === "reveal") {
        revealRound(state, round2, context);
      } else {
        closeRound(round2, context);
      }
    }
  }
};

// src/game/commands/scoring.ts
function requirePodium(state) {
  const steps = podiumSteps(ranking(state)).length;
  if (!state.podium || state.podium.step >= steps) refuse("NOT_VALID_NOW");
  return { podium: state.podium, steps };
}
var scoringCommands = {
  "score.add": {
    during: ["lobby", "running", "paused"],
    run(state, { playerId: playerId2, teamId, points: points2, reason }, context) {
      const known = playerId2 !== void 0 ? findPlayer(state, playerId2) : state.settings.team_mode && state.teams.find((team2) => team2.id === teamId);
      if (!known) refuse("NOT_FOUND");
      addScore(state, context, {
        playerId: playerId2,
        teamId,
        roundId: state.currentRoundId,
        points: points2,
        reason
      });
    }
  },
  "score.undo": {
    during: ["lobby", "running", "paused"],
    run(state, { entryId }, context) {
      const entry = state.entries.find((candidate) => candidate.id === entryId) ?? refuse("NOT_FOUND");
      if (entry.undone) refuse("ALREADY_UNDONE");
      if (entry.reason === "undo") refuse("NOT_VALID_NOW");
      undoScore(state, context, entry);
    }
  },
  "podium.next": {
    during: ["finished"],
    run(state, _data, context) {
      requirePodium(state).podium.step += 1;
      context.moment({ type: "podium" });
      context.skipHistory();
    }
  },
  "podium.skip": {
    during: ["finished"],
    run(state, _data, context) {
      const { podium, steps } = requirePodium(state);
      podium.step = steps;
      context.moment({ type: "podium" });
      context.skipHistory();
    }
  }
};

// src/game/commands/settings.ts
var settingsCommands = {
  "settings.update": {
    during: ["lobby", "running", "paused"],
    run(state, changes) {
      const { team_mode } = changes;
      if (team_mode !== void 0 && team_mode !== state.settings.team_mode && state.status !== "lobby") {
        refuse("NOT_VALID_NOW");
      }
      state.settings = { ...state.settings, ...changes };
    }
  }
};

// src/game/commands/teams.ts
var ACTIVE2 = ["lobby", "running", "paused"];
function requireTeam(state, teamId) {
  return state.teams.find((team2) => team2.id === teamId) ?? refuse("NOT_FOUND");
}
function checkName(state, name, exceptId) {
  if (!state.settings.team_mode) refuse("NOT_VALID_NOW");
  const key = name.toLowerCase();
  if (state.teams.some((team2) => team2.id !== exceptId && team2.name.toLowerCase() === key)) {
    refuse("NAME_TAKEN");
  }
}
function assign(state, playerId2, teamId, context) {
  const player2 = findPlayer(state, playerId2) ?? refuse("NOT_FOUND");
  if (teamId !== null) requireTeam(state, teamId);
  player2.teamId = teamId;
  context.save({ table: "player", op: "update", id: playerId2, values: { teamId } });
}
var teamCommands = {
  "team.create": {
    during: ACTIVE2,
    run(state, { name, color }, context) {
      checkName(state, name);
      const team2 = { id: context.newId(), name, color };
      state.teams.push(team2);
      context.save({
        table: "team",
        op: "insert",
        values: { ...team2, sessionId: state.sessionId }
      });
    }
  },
  "team.update": {
    during: ACTIVE2,
    run(state, { teamId, name, color }, context) {
      const team2 = requireTeam(state, teamId);
      checkName(state, name, teamId);
      Object.assign(team2, { name, color });
      context.save({ table: "team", op: "update", id: teamId, values: { name, color } });
    }
  },
  "team.delete": {
    during: ACTIVE2,
    run(state, { teamId }, context) {
      requireTeam(state, teamId);
      if (state.totals[teamId] !== void 0) refuse("TEAM_HAS_POINTS");
      state.teams = state.teams.filter((team2) => team2.id !== teamId);
      for (const player2 of state.players) if (player2.teamId === teamId) player2.teamId = null;
      context.save({ table: "team", op: "delete", id: teamId });
    }
  },
  "team.choose": {
    during: ["lobby"],
    run(state, { teamId }, context) {
      if (context.actor.role !== "player") refuse("NOT_ALLOWED");
      if (!state.settings.team_mode || state.settings.team_choice !== "player") {
        refuse("NOT_ALLOWED");
      }
      assign(state, context.actor.playerId, teamId, context);
    }
  },
  "player.setTeam": {
    during: ACTIVE2,
    run: (state, { playerId: playerId2, teamId }, context) => assign(state, playerId2, teamId, context)
  }
};

// src/game/registry.ts
var specs = {
  ...lobbyCommands,
  ...roundCommands,
  ...floorCommands,
  ...settingsCommands,
  ...scoringCommands,
  ...answerCommands,
  ...mediaCommands,
  ...teamCommands
};
function checkExpected(state, data) {
  if (!("expect" in data)) return;
  const expected2 = data.expect;
  const round2 = currentRound(state);
  if (round2?.id !== expected2.roundId || round2.opening !== expected2.opening || round2.status !== expected2.status) {
    refuse("STALE_STATE");
  }
}
function roundRows(before, after2) {
  const previous = new Map(before.rounds.map((round2) => [round2.id, round2]));
  const date2 = (time2) => time2 === null ? null : new Date(time2);
  return after2.rounds.flatMap((round2) => {
    const old = previous.get(round2.id);
    if (!old || old.status === round2.status && old.outcome === round2.outcome && old.openedAt === round2.openedAt && old.closedAt === round2.closedAt) {
      return [];
    }
    const { id: id3, status, outcome } = round2;
    const values = {
      status,
      outcome,
      openedAt: date2(round2.openedAt),
      closedAt: date2(round2.closedAt)
    };
    return [{ table: "round", op: "update", id: id3, values }];
  });
}
function apply(before, command, input) {
  const spec = specs[command.type];
  if (!spec.during.includes(before.status)) {
    refuse(before.status === "finished" ? "GAME_FINISHED" : "NOT_VALID_NOW");
  }
  const state = cloneState(before);
  checkExpected(state, command.data);
  const outcome = { state, rows: [], events: [], moments: [], announce: "now" };
  let history = true;
  spec.run(state, command.data, {
    ...input,
    save: (change) => outcome.rows.push(change),
    moment: (moment) => outcome.moments.push(moment),
    skipHistory: () => history = false,
    announce: (when) => outcome.announce = when
  });
  state.version += 1;
  if (history) {
    outcome.rows.push(...roundRows(before, state));
    state.sequence += 1;
    const { actor } = input;
    outcome.events.push({
      sequence: state.sequence,
      actor: actor.role === "display" ? "system" : actor.role,
      type: command.type,
      data: historyData(command, actor)
    });
  }
  return outcome;
}
function historyData(command, actor) {
  if (command.type === "player.join") {
    const { playerId: playerId2, teamId } = command.data;
    return { playerId: playerId2, teamId };
  }
  if (command.type === "rounds.set") {
    return { count: command.data.rounds.length };
  }
  return actor.role === "player" ? { ...command.data, playerId: actor.playerId } : command.data;
}

// src/realtime/room.ts
var REMEMBERED_REPLIES = 2e3;
var Room = class {
  constructor(state, options) {
    this.state = state;
    this.options = options;
  }
  state;
  options;
  waiting = [];
  working = null;
  replies = /* @__PURE__ */ new Map();
  /** The arrival time is taken here, before the command waits its turn. */
  submit(command, actor, receivedAt = this.options.clock.now()) {
    const known = this.replies.get(command.commandId);
    if (known) return known;
    const reply = this.enqueue(command, actor, receivedAt);
    this.replies.set(command.commandId, reply);
    if (this.replies.size > REMEMBERED_REPLIES) {
      this.replies.delete(this.replies.keys().next().value);
    }
    return reply;
  }
  system(command, actor = { role: "system" }, receivedAt = this.options.clock.now()) {
    const withId = { ...command, commandId: this.options.newId() };
    return this.enqueue(withId, actor, receivedAt);
  }
  /** Marks commands from before a restart as done, so retries are not applied again. */
  remember(commandIds) {
    const reply = Promise.resolve({ ok: true, version: this.state.version });
    for (const id3 of commandIds) this.replies.set(id3, reply);
  }
  enqueue(command, actor, receivedAt) {
    return new Promise((resolve3) => {
      const delays = this.options.delays();
      this.waiting.push({ command, actor, receivedAt, delays, resolve: resolve3 });
      this.working ??= this.work();
    });
  }
  /** Resolves once every command so far has been saved. */
  async settled() {
    while (this.working) await this.working;
  }
  async work() {
    await Promise.resolve();
    while (this.waiting.length > 0) await this.handle(this.waiting.splice(0));
    this.working = null;
  }
  /** Applies a group in order and saves it in one transaction. */
  async handle(group) {
    const before = this.state;
    let state = before;
    const changes = { rows: [], events: [] };
    const moments = [];
    const replies = [];
    let announce = "never";
    for (const waiting of group) {
      const { command, actor, receivedAt, delays } = waiting;
      try {
        const input = { now: receivedAt, actor, delays, newId: this.options.newId };
        const outcome = apply(state, command, input);
        state = outcome.state;
        changes.rows.push(...outcome.rows);
        for (const event of outcome.events) {
          changes.events.push({ ...event, commandId: command.commandId });
        }
        moments.push(...outcome.moments);
        if (outcome.announce === "now" || announce === "never") announce = outcome.announce;
        replies.push({ waiting, reply: { ok: true, version: state.version } });
      } catch (error) {
        if (!(error instanceof GameError)) this.options.onError(error);
        const code = error instanceof GameError ? error.code : "INTERNAL";
        replies.push({ waiting, reply: { ok: false, code } });
      }
    }
    if (changes.events.length > 0) {
      try {
        await this.options.save(changes, state);
      } catch (error) {
        this.options.onError(error);
        for (const { waiting } of replies) {
          this.replies.delete(waiting.command.commandId);
          waiting.resolve({ ok: false, code: "INTERNAL" });
        }
        return;
      }
    }
    this.state = state;
    if (state !== before) this.options.onChange(state, moments, announce);
    for (const { waiting, reply } of replies) waiting.resolve(reply);
  }
};

// src/realtime/scheduler.ts
var HOST_LIMIT_MS = 6 * 36e5;
var RETRY_MS = 1e3;
function nextDeadline(state) {
  const deadlines = [];
  if (state.hostLostAt !== null && (state.status === "lobby" || state.status === "paused")) {
    deadlines.push({
      at: state.hostLostAt + HOST_LIMIT_MS,
      command: { type: "host.timeout", data: {} }
    });
  }
  const round2 = currentRound(state);
  if (state.status === "running" && round2) {
    const data = { roundId: round2.id };
    if (round2.window) {
      deadlines.push({
        at: round2.window.closesAt,
        command: { type: "buzz.decide", data: { ...data, opening: round2.opening } }
      });
    } else if (round2.timer.endsAt !== null) {
      deadlines.push({ at: round2.timer.endsAt, command: { type: "timer.expired", data } });
    }
    for (const { endsAt } of Object.values(round2.penalties)) {
      if (endsAt !== null) deadlines.push({ at: endsAt, command: { type: "penalty.ended", data } });
    }
  }
  return deadlines.reduce(
    (first, deadline) => !first || deadline.at < first.at ? deadline : first,
    null
  );
}
var Scheduler = class {
  constructor(clock, state, run) {
    this.clock = clock;
    this.state = state;
    this.run = run;
  }
  clock;
  state;
  run;
  timeout;
  stopped = false;
  /** Called after every change, so there is always at most one timeout. */
  arm(minimumMs = 0) {
    clearTimeout(this.timeout);
    const deadline = this.stopped ? null : nextDeadline(this.state());
    if (!deadline) return;
    const wait = Math.max(minimumMs, Math.ceil(deadline.at - this.clock.now()));
    this.timeout = setTimeout(() => void this.check(), wait);
    this.timeout.unref();
  }
  async check() {
    const deadline = this.stopped ? null : nextDeadline(this.state());
    if (!deadline) return;
    if (deadline.at > this.clock.now()) {
      this.arm();
      return;
    }
    const reply = await this.run(deadline.command);
    if (!reply.ok) this.arm(reply.code === "INTERNAL" ? RETRY_MS : 1);
  }
  stop() {
    this.stopped = true;
    clearTimeout(this.timeout);
  }
};

// src/realtime/room-manager.ts
var KEEP_FINISHED_MS = 10 * 6e4;
var LiveRoom = class {
  probes = /* @__PURE__ */ new Map();
  displays = /* @__PURE__ */ new Set();
  /** Kept after the game ends, so that a presentation screen can reconnect to the podium. */
  code;
  room;
  scheduler;
  constructor(state, options, onChange) {
    const { db, clock, onError } = options;
    this.code = state.roomCode;
    this.room = new Room(state, {
      clock,
      onError,
      newId: randomUUID4,
      delays: () => this.delays(),
      save: (changes, next) => saveChanges(db, changes, next, clock.now()),
      onChange: (_state, moments, when) => {
        this.scheduler.arm();
        onChange(this, moments, when);
      }
    });
    this.scheduler = new Scheduler(
      clock,
      () => this.room.state,
      (command) => this.room.system(command)
    );
    this.scheduler.arm();
  }
  get state() {
    return this.room.state;
  }
  delays() {
    const delays = {};
    for (const [playerId2, probe] of this.probes) {
      if (probe.delayMs !== void 0) delays[playerId2] = probe.delayMs;
    }
    return delays;
  }
  submit(command, actor, receivedAt) {
    return this.room.submit(command, actor, receivedAt);
  }
  system(command, actor, receivedAt) {
    return this.room.system(command, actor, receivedAt);
  }
  settled() {
    return this.room.settled();
  }
  remember(commandIds) {
    this.room.remember(commandIds);
  }
};
var RoomManager = class {
  constructor(options) {
    this.options = options;
  }
  options;
  rooms = /* @__PURE__ */ new Map();
  listeners = [];
  discardListeners = [];
  onChange(listener) {
    this.listeners.push(listener);
  }
  /** Called when a room closes for good and everyone in it must leave. */
  onDiscard(listener) {
    this.discardListeners.push(listener);
  }
  add(state) {
    const room = new LiveRoom(state, this.options, (changed, moments, when) => {
      for (const listener of this.listeners) listener(changed, moments, when);
      const { status, sessionId: sessionId2 } = changed.state;
      if (status === "draft") this.discard(sessionId2);
      if (status === "finished") this.forgetLater(sessionId2);
    });
    this.rooms.set(state.sessionId, room);
    return room;
  }
  /** Continues every active game after a restart, paused. */
  async loadActive() {
    const { db } = this.options;
    for (const row of await activeSessions(db)) {
      try {
        const { state, savedAt } = await restoreState(db, row);
        const room = this.add(state);
        room.remember(await recentCommandIds(db, row.id));
        if (state.hostConnected || state.status === "running") {
          const lost = { type: "host.connected", data: { connected: false } };
          await room.system(lost, { role: "system" }, savedAt);
        }
      } catch (error) {
        this.options.onError(error);
      }
    }
  }
  /** Opens a draft and returns its new room code, or null if it is not a draft. */
  async open(sessionId2) {
    const { db, clock } = this.options;
    const [row] = await db.select().from(gameSession).where(eq15(gameSession.id, sessionId2));
    if (row?.status !== "draft") return null;
    const rounds = await sessionRounds(db, sessionId2);
    const state = createState({
      sessionId: sessionId2,
      hostId: row.hostId,
      title: row.title,
      settings: row.settings,
      rounds: rounds.map(({ id: id3, position, questionId, snapshot }) => ({
        id: id3,
        position,
        questionId,
        snapshot
      }))
    });
    state.status = "lobby";
    state.version = row.stateVersion + 1;
    state.sequence = await this.lastSequence(sessionId2);
    state.hostLostAt = clock.now();
    state.roomCode = createRoomCode((code) => this.findByCode(code) !== void 0);
    if (!await saveOpened(db, state, clock.now())) return null;
    this.add(state);
    return state.roomCode;
  }
  /** A lobby that expired and was opened again continues its earlier history. */
  async lastSequence(sessionId2) {
    const rows = await this.options.db.select({ sequence: gameEvent.sequence }).from(gameEvent).where(eq15(gameEvent.sessionId, sessionId2));
    return Math.max(0, ...rows.map((event) => event.sequence));
  }
  findByCode(code) {
    return [...this.rooms.values()].find((room) => room.state.roomCode === code);
  }
  findForDisplay(code) {
    return this.findByCode(code) ?? [...this.rooms.values()].find(
      (room) => room.code === code && room.state.status === "finished"
    );
  }
  /** Finds an active game, or loads a finished one so that people can see its result. */
  async get(sessionId2) {
    const known = this.rooms.get(sessionId2);
    if (known) return known;
    const state = await this.state(sessionId2);
    if (!state) return void 0;
    const loaded = this.rooms.get(sessionId2) ?? this.add(state);
    this.forgetLater(sessionId2);
    return loaded;
  }
  async state(sessionId2) {
    const known = this.rooms.get(sessionId2);
    if (known) return known.state;
    const { db } = this.options;
    const [row] = await db.select().from(gameSession).where(eq15(gameSession.id, sessionId2));
    return row?.status === "finished" ? finishedState(db, row) : void 0;
  }
  delays(sessionId2) {
    return this.rooms.get(sessionId2)?.delays() ?? {};
  }
  async checkDeadlines() {
    await Promise.all([...this.rooms.values()].map((room) => room.scheduler.check()));
  }
  discard(sessionId2) {
    const room = this.rooms.get(sessionId2);
    if (!room) return;
    room.scheduler.stop();
    this.rooms.delete(sessionId2);
    for (const listener of this.discardListeners) listener(sessionId2);
  }
  /** Frees the memory of a finished game once everyone has left. */
  forgetLater(sessionId2) {
    setTimeout(() => {
      const room = this.rooms.get(sessionId2);
      if (!room) return;
      if (room.probes.size + room.displays.size > 0) this.forgetLater(sessionId2);
      else this.discard(sessionId2);
    }, KEEP_FINISHED_MS).unref();
  }
  stopClocks() {
    for (const room of this.rooms.values()) room.scheduler.stop();
  }
  /** Waits until every change is saved, so that a restart loses nothing. */
  async settled() {
    await Promise.all([...this.rooms.values()].map((room) => room.settled()));
  }
};

// src/server.ts
var DAY_MS2 = 864e5;
async function createServer(options) {
  const { config, db, clock } = options;
  const app = createApp(config, options.logStream);
  for (const warning of config.warnings) app.log.warn(warning);
  await migrateAndSeed(db, options.migrationsDir);
  const token = await ensureOwner(db, config.ownerEmail, clock.now());
  if (token) options.announceSetupLink(`${config.publicOrigin}/setup#${token}`);
  const onError = (error) => app.log.error({ kind: error?.name, stack: stackOnly(error) }, "game error");
  const cleanUp = () => removeUnusedMedia(db, config.mediaDir).catch(onError);
  await cleanUp();
  const daily = setInterval(() => void cleanUp(), DAY_MS2);
  daily.unref();
  const rooms = new RoomManager({ db, clock, onError });
  await rooms.loadActive();
  const codeFailures = new FailureLimiter(clock, 20, 6e4);
  const gateway = new Gateway(app.server, { config, db, clock, rooms, codeFailures });
  await registerRoutes(app, { config, db, clock, rooms, codeFailures, connections: gateway });
  await app.ready();
  return {
    app,
    rooms,
    config,
    async close() {
      clearInterval(daily);
      rooms.stopClocks();
      await gateway.close();
      await rooms.settled();
      await app.close();
    }
  };
}

// src/main.ts
async function main() {
  const config = loadConfig(process.env);
  const { db, close } = connect(config.databaseUrl);
  const server = await createServer({
    config,
    db,
    clock: systemClock,
    migrationsDir: fileURLToPath(new URL("./db/migrations", import.meta.url)),
    announceSetupLink: (link) => {
      console.log(
        `
Set the owner's password with this one-time link (valid for 72 hours):
${link}
`
      );
    }
  });
  await server.app.listen({ port: config.port, host: "0.0.0.0" });
  const stop2 = () => {
    void server.close().then(close).then(() => process.exit(0));
  };
  process.once("SIGTERM", stop2);
  process.once("SIGINT", stop2);
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : "The server could not start.");
  process.exit(1);
});
//# sourceMappingURL=main.js.map
