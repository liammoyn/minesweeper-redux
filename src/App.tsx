import { useState } from "react";
import { BoardComp } from "./components/BoardComp";
import type { Space } from "./minesweeper/types";
import { getNewBoard } from "./minesweeper/boardGenerator";

import "./index.css";

export function App() {
  const rows = 20
  const cols = 20
  const bombs = 20
  const [spaces, setSpaces] = useState<Space[][]>(getNewBoard(rows, cols, bombs).grid)

  const onOpen = (pos: [number, number]) => {
    const newSpaces = spaces.map((row, ridx) => row.map((s, cidx) => {
      if (ridx == pos[0] && cidx == pos[1]) {
        return {
          ...s,
          isOpen: true,
        }
      } else {
        return s
      }
    }))
    setSpaces(newSpaces)
  }

  return (
    <div className="text-center relative z-10">
      <BoardComp
        rows={rows}
        cols={cols}
        spaces={spaces}
        onOpen={onOpen}
      />
    </div>
  );
}

export default App;
