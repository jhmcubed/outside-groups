import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { fakeRelay } from "./test/fixtures";

function setAddress(path: string) {
  window.history.replaceState(null, "", path);
}

describe("the board", () => {
  beforeEach(() => setAddress("/"));

  it("starts with the most active players when nobody's picked, and says so in the address", async () => {
    render(<App fetcher={fakeRelay()} />);
    const table = await screen.findByRole("table");
    // bravo has three events, charlie one, alpha none: all three fit, most active first
    const heads = within(table).getAllByRole("columnheader").map((h) => h.textContent);
    expect(heads).toEqual(["what", "Bravo", "Charlie", "Alpha"]);
    expect(window.location.search).toBe("?p=bravo,charlie,alpha");
  });

  it("lights the best in each row: the highest quest points, the maxed total level", async () => {
    setAddress("/?p=alpha,bravo");
    render(<App fetcher={fakeRelay()} />);
    const qp = (await screen.findByText("quest points")).closest("tr")!;
    expect(within(qp).getByText("320")).toHaveClass("best");
    expect(within(qp).getByText("300")).not.toHaveClass("best");
    const total = screen.getByText("total level").closest("tr")!;
    expect(within(total).getByText("2,376")).toHaveClass("best");
  });

  it("adds a player from the group and puts them on the board", async () => {
    setAddress("/?p=alpha");
    render(<App fetcher={fakeRelay()} />);
    await screen.findByRole("table");
    await userEvent.click(screen.getByRole("button", { name: "Charlie" }));
    expect(await screen.findByRole("columnheader", { name: "Charlie" })).toBeInTheDocument();
    expect(window.location.search).toBe("?p=alpha,charlie");
  });

  it("compares personal bests with the fastest lit, and tells the feed's kill run as one line", async () => {
    setAddress("/?p=alpha,bravo");
    render(<App fetcher={fakeRelay()} />);
    await screen.findByRole("table");
    await userEvent.click(screen.getByRole("tab", { name: "personal bests" }));
    const vork = screen.getByText("Vorkath").closest("tr")!;
    expect(within(vork).getByText("1:12.60")).toHaveClass("best");
    expect(window.location.hash).toBe("#pbs");
    await userEvent.click(screen.getByRole("tab", { name: "lately" }));
    expect(screen.getByText("Vorkath · kills 39–40")).toBeInTheDocument();
  });

  it("says so when the relay can't be reached", async () => {
    const down = (async () => new Response("down", { status: 503 })) as unknown as typeof fetch;
    render(<App fetcher={down} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn't reach outside.wiki's relay");
  });
});
