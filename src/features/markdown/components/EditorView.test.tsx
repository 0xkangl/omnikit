// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { EditorView } from "./EditorView";

afterEach(cleanup);

it.each([false, true])(
  "lets Tab leave the Markdown editor (shift=%s)",
  async (shift) => {
    const user = userEvent.setup();
    const change = vi.fn();
    render(
      <>
        <button>Before</button>
        <EditorView value="hello" onChange={change} placeholder="Markdown" />
        <button>After</button>
      </>,
    );
    screen.getByRole("textbox").focus();
    await user.tab({ shift });
    expect(
      screen.getByRole("button", { name: shift ? "Before" : "After" }),
    ).toHaveFocus();
    expect(change).not.toHaveBeenCalled();
  },
);
