/**
 * Browser end-to-end tests. Needs a built web app (`bun run build`) and a Chromium:
 *   bunx playwright install chromium     # once
 *   bun run test:e2e
 * Set PLAYWRIGHT_CHROMIUM_PATH to use an existing Chromium binary.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { chromium, type Browser, type Page } from "playwright";

const PORT = 4311;
const base = `http://127.0.0.1:${PORT}`;

let server: Bun.Subprocess;
let browser: Browser;

beforeAll(async () => {
	server = Bun.spawn(["bun", "apps/server/src/index.ts"], {
		env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1", TURN_SKIP_MS: "500" },
		stdout: "ignore",
		stderr: "inherit"
	});
	for (let i = 0; i < 50; i++) {
		try {
			if ((await fetch(`${base}/healthz`)).ok) break;
		} catch {
			await Bun.sleep(100);
		}
	}
	browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined });
});

afterAll(async () => {
	await browser?.close();
	server?.kill();
});

const player = async (name: string, viewport = { width: 1100, height: 900 }) => {
	const ctx = await browser.newContext({ viewport, hasTouch: viewport.width < 960 });
	const page = await ctx.newPage();
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
	return { page, errors, ctx };
};

const createRoom = async (page: Page, name: string) => {
	await page.goto(base);
	await page.locator(".field__input").first().fill(name);
	await page.getByRole("button", { name: "Create room" }).click();
	await page.waitForURL(/\/room\/[A-Z0-9]{5}$/);
	await page.waitForSelector(".board--edit");
	return page.url().split("/").pop()!;
};

const joinRoom = async (page: Page, code: string, name: string) => {
	await page.goto(`${base}/room/${code}`);
	await page.locator(".field__input").fill(name);
	await page.getByRole("button", { name: "Join room" }).click();
	await page.waitForSelector(".board--edit");
};

const startGame = async (host: Page, guest: Page) => {
	await host.getByRole("button", { name: "I'm ready" }).click();
	await guest.getByRole("button", { name: "I'm ready" }).click();
	await host.getByRole("button", { name: "Start the game" }).click();
	await host.waitForSelector(".board--play");
	await guest.waitForSelector(".board--play");
};

describe("browser e2e", () => {
	test("rematch: switching the board size applies to everyone", async () => {
		const a = await player("Ann");
		const b = await player("Bo");
		const code = await createRoom(a.page, "Ann");
		await joinRoom(b.page, code, "Bo");
		await startGame(a.page, b.page);
		for (let i = 0; i < 30; i++) {
			if (await a.page.locator(".over").count()) break;
			const mover = (await a.page.locator(".board-panel--live").count()) ? a.page : b.page;
			await mover.locator(".cell--pickable").first().click({ timeout: 1000 }).catch(() => {});
			await mover.waitForTimeout(80);
		}
		await a.page.locator(".over").waitFor();
		await b.page.locator(".over").waitFor();

		await b.page.getByRole("radio", { name: /7×7/ }).click();
		await a.page.locator('[role="radio"][aria-checked="true"]', { hasText: "7×7" }).waitFor();
		await a.page.getByRole("radio", { name: /5×5/ }).click();
		await b.page.locator('[role="radio"][aria-checked="true"]', { hasText: "5×5" }).waitFor();
		await b.page.getByRole("radio", { name: /7×7/ }).click();
		await a.page.locator('[role="radio"][aria-checked="true"]', { hasText: "7×7" }).waitFor();

		await a.page.getByRole("button", { name: "Play again" }).click();
		await b.page.getByRole("button", { name: "Play again" }).click();
		await a.page.waitForSelector(".board--n7.board--edit");
		await b.page.waitForSelector(".board--n7.board--edit");
		expect(await a.page.locator(".board .cell").count()).toBe(49);
		expect(await b.page.locator(".board .cell").count()).toBe(49);
		expect([...a.errors, ...b.errors]).toEqual([]);
		await a.ctx.close();
		await b.ctx.close();
	}, 60_000);

	test("win patterns: pick X at creation, outline its cells, switch to Frame on the rematch", async () => {
		const a = await player("Ann");
		const b = await player("Bo");
		await a.page.goto(base);
		await a.page.locator(".field__input").first().fill("Ann");
		await a.page.getByRole("radio", { name: "X", exact: true }).click();
		await a.page.getByRole("button", { name: "Create room" }).click();
		await a.page.waitForURL(/\/room\/[A-Z0-9]{5}$/);
		await a.page.waitForSelector(".board--edit");
		expect(await a.page.locator(".cell--goal").count()).toBe(9);
		const code = a.page.url().split("/").pop()!;
		await joinRoom(b.page, code, "Bo");
		expect(await b.page.locator(".cell--goal").count()).toBe(9);
		await startGame(a.page, b.page);
		// Both boards are 1..25 in order, so calling 1, 2, 3... covers the X when 25 is called.
		for (let i = 0; i < 30; i++) {
			if (await a.page.locator(".over").count()) break;
			const mover = (await a.page.locator(".board-panel--live").count()) ? a.page : b.page;
			await mover.locator(".cell--pickable").first().click({ timeout: 1000 }).catch(() => {});
			await mover.waitForTimeout(80);
		}
		await a.page.locator(".over").waitFor();
		await b.page.locator(".over").waitFor();
		await b.page.getByRole("radio", { name: "Frame" }).click();
		await a.page.locator('[role="radio"][aria-checked="true"][aria-label="Frame"]').waitFor();
		await a.page.getByRole("button", { name: "Play again" }).click();
		await b.page.getByRole("button", { name: "Play again" }).click();
		await a.page.waitForSelector(".board--edit");
		await b.page.waitForSelector(".board--edit");
		expect(await a.page.locator(".cell--goal").count()).toBe(16);
		expect(await b.page.locator(".cell--goal").count()).toBe(16);
		expect([...a.errors, ...b.errors]).toEqual([]);
		await a.ctx.close();
		await b.ctx.close();
	}, 60_000);

	test("7x7 room: pick the size at creation, get 49 tiles and BINNGOO letters", async () => {
		const a = await player("Ann");
		const b = await player("Bo");
		await a.page.goto(base);
		await a.page.locator(".field__input").first().fill("Ann");
		await a.page.getByRole("radio", { name: /7×7/ }).click();
		await a.page.getByRole("button", { name: "Create room" }).click();
		await a.page.waitForURL(/\/room\/[A-Z0-9]{5}$/);
		await a.page.waitForSelector(".board--n7");
		expect(await a.page.locator(".board .cell").count()).toBe(49);
		const code = a.page.url().split("/").pop()!;
		await joinRoom(b.page, code, "Bo");
		expect(await b.page.locator(".board .cell").count()).toBe(49);
		await startGame(a.page, b.page);
		expect(await a.page.locator(".letters__l").allTextContents()).toEqual(["B", "I", "N", "N", "G", "O", "O"]);
		expect(a.errors.concat(b.errors)).toEqual([]);
		await a.ctx.close();
		await b.ctx.close();
	});

	test("two players: create, join, chat, play to a win, play again", async () => {
		const a = await player("ann");
		const b = await player("bo");
		const code = await createRoom(a.page, "Ann");
		await joinRoom(b.page, code, "Bo");

		await a.page.getByRole("button", { name: "Shuffle" }).click();
		await startGame(a.page, b.page);

		await b.page.locator(".chat__input").fill("hello from bo");
		await b.page.locator(".send").click();
		await a.page.getByText("hello from bo").waitFor();

		for (let i = 0; i < 25; i++) {
			// Whoever's board is live moves; stop once the results show.
			let mover: Page | null = null;
			for (let tries = 0; tries < 100 && !mover; tries++) {
				if (await a.page.locator(".over").count()) break;
				if (await a.page.locator(".board-panel--live").count()) mover = a.page;
				else if (await b.page.locator(".board-panel--live").count()) mover = b.page;
				else await a.page.waitForTimeout(50);
			}
			if (!mover) break;
			await mover.locator(".cell--pickable").first().click();
			await mover.waitForTimeout(80);
		}
		await a.page.locator(".over").waitFor();
		await b.page.locator(".over").waitFor();

		// Ann asks for a rematch and sees the vote; Bo saying yes starts it for both.
		await a.page.getByRole("button", { name: "Play again" }).click();
		await a.page.getByRole("heading", { name: "Rematch" }).waitFor();
		await b.page.getByText(/Ann is in/).waitFor();
		await b.page.getByRole("button", { name: "Play again" }).click();
		await a.page.waitForSelector(".board--edit");
		await b.page.waitForSelector(".board--edit");

		expect([...a.errors, ...b.errors]).toEqual([]);
		await a.ctx.close();
		await b.ctx.close();
	}, 60_000);

	test("a reload mid-game resumes the same seat", async () => {
		const a = await player("ann");
		const b = await player("bo");
		const code = await createRoom(a.page, "Ann");
		await joinRoom(b.page, code, "Bo");
		await startGame(a.page, b.page);

		await a.page.locator(".cell--pickable").first().click();
		await a.page.reload();
		await a.page.waitForSelector(".board--play");
		expect(await a.page.locator(".cell--struck").count()).toBe(1);
		await expect(a.page.locator(".player--you").innerText()).resolves.toContain("Ann");
		await a.ctx.close();
		await b.ctx.close();
	}, 30_000);

	test("phone layout fits a short screen and chat opens as a sheet", async () => {
		const phone = { width: 375, height: 560 };
		const a = await player("ann", phone);
		const b = await player("bo", phone);
		const code = await createRoom(a.page, "Ann");
		await joinRoom(b.page, code, "Bo");

		// The main action and the chat bar stay on screen without scrolling.
		const inView = async (page: Page, selector: string) => {
			const box = (await page.locator(selector).first().boundingBox())!;
			return box.y >= 0 && box.y + box.height <= phone.height;
		};
		expect(await inView(a.page, ".room__foot .btn--primary")).toBe(true);
		expect(await inView(a.page, ".dock")).toBe(true);

		await startGame(a.page, b.page);
		expect(await inView(a.page, ".board-panel")).toBe(true);
		expect(await inView(a.page, ".dock")).toBe(true);

		await b.page.locator(".dock").click();
		await b.page.locator(".chat__input").fill("hi from a phone");
		await b.page.locator(".send").click();
		await a.page.locator(".dock", { hasText: "hi from a phone" }).waitFor();
		await b.page.keyboard.press("Escape");
		await b.page.locator(".chat--sheet").waitFor({ state: "detached" });

		expect([...a.errors, ...b.errors]).toEqual([]);
		await a.ctx.close();
		await b.ctx.close();
	}, 30_000);

	test("joining a missing room shows a clear message", async () => {
		const a = await player("ann");
		await a.page.goto(base);
		await a.page.locator(".field__input--code").fill("ZZZZZ");
		await a.page.getByRole("button", { name: "Find room" }).click();
		await a.page.getByText("No room called ZZZZZ").waitFor();
		await a.ctx.close();
	}, 30_000);

	test("tap-to-swap rearranges the board", async () => {
		const a = await player("ann");
		await createRoom(a.page, "Ann");
		const first = () => a.page.locator(".cell").nth(0).innerText();
		expect(await first()).toBe("1");
		await a.page.locator(".cell").nth(0).click();
		await a.page.locator(".cell").nth(4).click();
		await a.page.waitForTimeout(450);
		expect(await first()).toBe("5");
		await a.ctx.close();
	}, 30_000);
});
