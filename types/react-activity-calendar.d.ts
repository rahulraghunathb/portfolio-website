declare module "react-activity-calendar" {
  import type { CSSProperties, FunctionComponent, ReactElement } from "react"

  export interface Activity {
    date: string
    count: number
    level: 0 | 1 | 2 | 3 | 4
  }

  export interface Props {
    username?: string
    data?: Activity[]
    theme?: Record<string, string[]>
    colorScheme?: "light" | "dark"
    labels?: {
      totalCount?: string
      legend?: {
        less: string
        more: string
      }
    }
    totalCount?: number
    blockMargin?: number
    blockRadius?: number
    blockSize?: number
    fontSize?: number
    style?: CSSProperties
    loading?: boolean
    renderBlock?: (block: ReactElement, activity: Activity) => ReactElement
  }

  export const ActivityCalendar: FunctionComponent<Props>
}
