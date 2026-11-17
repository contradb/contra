import { createContext } from "react"
import * as LibFigure from "@/libfigure"

const DialectContext = createContext(LibFigure.defaultDialect)

export default DialectContext
