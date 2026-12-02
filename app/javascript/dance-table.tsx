import * as React from "react"
import { useEffect } from "react"
import {
  columnVisibilityFeature,
  createColumnHelper,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { NaturalNumberEditor } from "./natural-number-editor"
import Filter from "./filter"
import { Breakpoint } from "./use-bootstrap3-breakpoint"

// TanStack Table v9 needs its features registered explicitly. The table is
// server-driven (manual sorting + manual pagination), so only the state /
// handler features are needed; no client row models.
const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  columnVisibilityFeature,
})

// TODO: use rails route helpers
const choreographerPath = (cid: number): string => {
  return "/choreographers/" + cid
}
const userPath = (cid: number): string => {
  return "/users/" + cid
}
const dancePath = (danceId: number): string => {
  return "/dances/" + danceId
}

const ChoreographerCell = (props: any): React.JSX.Element => {
  const values: SearchDancesDanceJson = props.row.original
  return (
    <a href={choreographerPath(values.choreographer_id)}>
      {values.choreographer_name}
    </a>
  )
}

const UserCell = (props: any): React.JSX.Element => {
  const values: SearchDancesDanceJson = props.row.original
  return <a href={userPath(values.user_id)}>{values.user_name}</a>
}

const DanceTitleCell = (props: any): React.JSX.Element => {
  const values: SearchDancesDanceJson = props.row.original
  return <a href={dancePath(values.id)}>{values.title}</a>
}

// time looks like: '2019-10-13T06:22:08.818Z'
const DateCell = (time: string): React.JSX.Element => (
  <>{new Date(time).toLocaleDateString()}</>
)

const CreatedAtDateCell = (props: any /* Cell */): React.JSX.Element =>
  DateCell(props.row.original.created_at)

const UpdatedAtDateCell = (props: any /* Cell */): React.JSX.Element =>
  DateCell(props.row.original.updated_at)

const MatchingFiguresHtmlCell = (props: any /* Cell */): React.JSX.Element => (
  <div
    dangerouslySetInnerHTML={{
      __html: props.row.original.matching_figures_html,
    }}
  />
)

type ColumnDefinition = {
  header: string
  accessorKey: string
  cell?: (props: any) => React.JSX.Element
  show: Breakpoint.Xs | Breakpoint.Md | false
  enableSorting?: boolean
}

const columnHelper = createColumnHelper<any, SearchDancesDanceJson>()

export const columnDefinitions: Array<any> = columnHelper.columns([
  columnHelper.accessor("title", {
    header: "Title",
    cell: DanceTitleCell,
    meta: { show: Breakpoint.Xs },
  }),
  columnHelper.accessor("choreographer_name", {
    header: "Choreographer",
    cell: ChoreographerCell,
    meta: { show: Breakpoint.Xs },
  }),
  columnHelper.accessor("hook", {
    header: "Hook",
    meta: { show: Breakpoint.Xs },
  }),
  columnHelper.accessor("formation", {
    header: "Formation",
    meta: { show: Breakpoint.Md },
  }),
  columnHelper.accessor("user_name", {
    header: "User",
    cell: UserCell,
    meta: { show: Breakpoint.Md },
  }),
  columnHelper.accessor("created_at", {
    header: "Entered",
    cell: CreatedAtDateCell,
    meta: { show: Breakpoint.Md },
  }),
  columnHelper.accessor("updated_at", {
    header: "Updated",
    cell: UpdatedAtDateCell,
    meta: { show: false },
  }),
  columnHelper.accessor("publish", { header: "Sharing", meta: { show: false } }),
  columnHelper.accessor("matching_figures_html", {
    header: "Figures",
    meta: { show: false },
    cell: MatchingFiguresHtmlCell,
    enableSorting: false,
  }),
] as any)

// Column metadata that react-table 7 kept in the column definition itself is
// now app metadata; keep the same shape for the visibility toggles.
const columnMeta: Array<{ header: string; show: ColumnDefinition["show"] }> =
  columnDefinitions.map((c: any) => ({
    header: c.header as string,
    show: (c as any).meta && (c as any).meta.show,
  }))

function PaginationSentence({
  pageOffset,
  pageCount,
  matchCount,
  isFiltered,
}: {
  pageOffset: number
  pageCount: number
  matchCount: number
  isFiltered: boolean
}): React.JSX.Element {
  return (
    <span>
      Showing {pageOffset + 1} to {pageOffset + pageCount} of {matchCount}{" "}
      {isFiltered && "filtered"} dances.
    </span>
  )
}

function DanceTableTh({
  header,
  table,
}: {
  header: any // Header<typeof features, SearchDancesDanceJson, unknown>
  table: any
}): React.JSX.Element {
  const sorted = header.column.getIsSorted()
  return (
    <th
      onClick={header.column.getToggleSortingHandler()}
      className={"dance-table-th"}
    >
      <div>
        {header.isPlaceholder ? null : <table.FlexRender header={header} />}{" "}
        {/* Add a sort direction indicator */}
        {sorted ? (
          <span
            className={
              "glyphicon " +
              (sorted === "desc"
                ? "glyphicon-sort-by-attributes-alt"
                : "glyphicon-sort-by-attributes")
            }
            style={{ opacity: 0.5 }}
          ></span>
        ) : (
          <span
            className="glyphicon glyphicon-sort"
            style={{ opacity: 0.2 }}
          ></span>
        )}
      </div>
    </th>
  )
}

// see allso the type SortingRule<D>
type SortByElement = {
  id: string // "title" | "choreographer_name" | "hook" | "formation" | "user_name" | "created_at" | "updated_at"
  desc?: boolean
}
export type SortBy = Array<SortByElement>

export const sortByParam = (sortBy: SortBy): string =>
  sortBy
    .map(sbe => (sbe.id ? sbe.id + (sbe.desc ? "D" : "A") : sbe + "A"))
    .join("")

export type FetchDataFn = ({
  pageSize,
  pageIndex,
  sortBy,
  filter,
}: {
  pageSize: number
  pageIndex: number
  sortBy: SortBy
  filter: Filter
}) => void

export function DanceTable({
  searchDancesJson,
  fetchDataFn,
  pageCount: controlledPageCount,
  filter,
  initialSortBy = [],
  visibleColumns,
  setVisibleColumns,
}: {
  searchDancesJson: SearchDancesJson
  fetchDataFn: FetchDataFn
  pageCount: number
  filter: Filter
  initialSortBy?: any // SortBy
  visibleColumns: boolean[]
  setVisibleColumns: (val: boolean[]) => void
}): React.JSX.Element {
  const table = useTable({
    features,
    columns: columnDefinitions,
    data: searchDancesJson.dances,
    manualPagination: true,
    manualSorting: true,
    pageCount: controlledPageCount,
    initialState: {
      sorting: initialSortBy,
      pagination: { pageIndex: 0, pageSize: 10 },
    },
  } as any)

  const columns = table.getAllLeafColumns()
  const { sorting, pagination } = table.state as any
  const sortBy: SortBy = sorting
  const pageIndex: number = pagination.pageIndex
  const pageSize: number = pagination.pageSize

  useEffect(() => {
    if (columnDefinitions.length !== columns.length)
      throw new Error("columns and columnDefinitions are not the same length")
    for (let i = 0; i < columns.length; i++) {
      const show = visibleColumns[i]
      if (show !== columns[i].getIsVisible()) columns[i].toggleVisibility(!show)
    }
  }, [columns, visibleColumns])

  // again, need to worry about the return value of this first arg to useEffect
  useEffect(() => fetchDataFn({ pageIndex, pageSize, sortBy, filter }), [
    fetchDataFn,
    pageIndex,
    pageSize,
    sortBy,
    filter,
  ])

  return (
    <>
      <ColumnVisToggles
        columns={columns}
        visibleColumns={visibleColumns}
        setVisibleColumns={setVisibleColumns}
      />
      <table className="table table-bordered table-hover table-condensed dances-table-react">
        <thead>
          {table.getHeaderGroups().map((headerGroup: any) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header: any) => (
                <DanceTableTh
                  header={header}
                  table={table}
                  key={header.id}
                />
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row: any) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell: any) => (
                <td key={cell.id}>
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="dance-table-footer">
        <div className="form-inline">
          <PaginationSentence
            pageOffset={pageIndex * pageSize}
            pageCount={searchDancesJson.dances.length}
            matchCount={searchDancesJson.numberMatching}
            isFiltered={
              searchDancesJson.numberMatching !==
              searchDancesJson.numberSearched
            }
          />
        </div>
        <div className="form-inline">
          <label>
            Results per page:{" "}
            <select
              value={pageSize}
              onChange={e => {
                table.setPageSize(Number(e.target.value))
              }}
              className="form-control"
            >
              {[10, 30, 100].map(pageSize => (
                <option key={pageSize}>{pageSize}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-inline">
          <label>
            Go to page:{" "}
            <NaturalNumberEditor
              value={pageIndex + 1}
              setValue={n => table.setPageIndex(n - 1)}
              inputProperties={{
                className: "page-number-entry",
                style: { width: "100px" },
              }}
            />
          </label>{" "}
        </div>
        <div className="">
          <div className="pagination">
            <TurnPageButton
              onClick={() => {
                table.setPageIndex(0)
              }}
              isDisabled={!table.getCanPreviousPage()}
              label="<<"
            />{" "}
            <TurnPageButton
              onClick={() => table.previousPage()}
              isDisabled={!table.getCanPreviousPage()}
              label="<"
            />{" "}
            <TurnPageButton
              onClick={() => table.nextPage()}
              isDisabled={!table.getCanNextPage()}
              label=">"
            />{" "}
            <TurnPageButton
              onClick={() => {
                table.setPageIndex(table.getPageCount() - 1)
              }}
              isDisabled={!table.getCanNextPage()}
              label=">>"
            />
          </div>
        </div>
      </div>
    </>
  )
}

function TurnPageButton({
  label,
  onClick,
  isDisabled = false,
}: {
  label: "<<" | "<" | ">" | ">>"
  onClick: () => void
  isDisabled?: boolean
}): React.JSX.Element {
  let glyphicon: string
  if (label === "<<") glyphicon = "glyphicon-fast-backward"
  else if (label === "<" || label === ">") glyphicon = "glyphicon-play"
  else if (label === ">>") glyphicon = "glyphicon-fast-forward"
  else throw new Error("unexpected label " + label)
  const flipClass: string = label === "<" ? " flipped-glyphicon" : ""

  return (
    <button
      className="btn btn-default"
      onClick={onClick}
      disabled={isDisabled}
      data-testid={label}
    >
      <span className={`glyphicon ${glyphicon}${flipClass}`}></span>
    </button>
  )
}

export interface SearchDancesDanceJson {
  id: number
  title: string
  choreographer_id: number
  choreographer_name: string
  formation: string
  hook: string
  user_id: number
  user_name: string
  created_at: string
  updated_at: string
  publish: string
  figures: string
  matching_figures_html: string
}

export interface SearchDancesJson {
  numberSearched: number
  numberMatching: number
  dances: Array<SearchDancesDanceJson>
}

const ColumnVisToggles = ({
  columns,
  visibleColumns,
  setVisibleColumns,
}: {
  columns: any[]
  visibleColumns: boolean[]
  setVisibleColumns: (val: boolean[]) => void
}): React.JSX.Element => {
  return (
    <div className="table-column-vis-wrap">
      <label>Show columns </label>
      <div className="table-column-vis-toggles">
        {columns.map((column, i) => (
          <ColumnVisToggle
            column={column}
            index={i}
            visible={visibleColumns[i]}
            setVisible={vis => {
              const copy = [...visibleColumns]
              copy[i] = vis
              setVisibleColumns(copy)
            }}
            key={i}
          />
        ))}
      </div>
    </div>
  )
}

const ColumnVisToggle = ({
  column,
  index,
  visible,
  setVisible,
}: {
  column: any
  index: number
  visible: boolean
  setVisible: (vis: boolean) => void
}): React.JSX.Element => {
  const toggleVisClass = visible ? "toggle-vis-active" : "toggle-vis-inactive"
  const className = "btn btn-xs " + toggleVisClass
  return (
    <button className={className} onClick={() => setVisible(!visible)}>
      {columnMeta[index].header}
    </button>
  )
}

export default DanceTable
