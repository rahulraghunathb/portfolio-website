declare module "react-github-calendar" {
  import type { FunctionComponent } from "react"
  import type { Props as ActivityCalendarProps, Activity } from "react-activity-calendar"

  export interface Props extends Omit<ActivityCalendarProps, "data"> {
    username: string
    year?: number | "last"
    transformData?: (data: Activity[]) => Activity[]
    hideColorLegend?: boolean
    hideMonthLabels?: boolean
    hideTotalCount?: boolean
  }

  export const GitHubCalendar: FunctionComponent<Props>
}
