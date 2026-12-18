// Each stable pattern's preview, by registry name: the pattern from '@mylder/perron/patterns'
// with sample data in the content-design voice (patterns/samples.ts), and the page's `props` laid
// over it, so a page can ask for any variant or state. A preview with state or a portal is a
// client component of its own in patterns/. A preview draws no backdrop: the page's frame gives
// the glass ones the map.
import { FilterChip, IconButton, LinkButton } from '@mylder/perron'
import {
  DataStateKey,
  DayProfileChart,
  DepartureRow,
  DetailHeader,
  DisruptionCard,
  KioskBar,
  ReportStrip,
  ScaleBar,
  SourceLine,
  StopTimeline,
  TopBar,
  VehicleTable,
} from '@mylder/perron/patterns'
import { PackageIcon } from '@/components/site/PackageIcon.tsx'
import type { Previews } from './index.ts'
import { DataStatePanelPreview } from './patterns/DataStatePanelPreview.tsx'
import { DetailPanelPreview } from './patterns/DetailPanelPreview.tsx'
import {
  BUS_HEADER,
  DATA_STATE_KEY,
  DAY_PROFILE,
  DEPARTURE,
  DISRUPTION,
  KIOSK,
  METERS_PER_PIXEL,
  MODES,
  REPORT_COUNTS,
  SOURCES,
  STATION_HEADER,
  STOG_TRIP,
  TOP_BAR_TIME,
  VEHICLES,
} from './patterns/samples.ts'

/** The top bar's filters as Mylder writes them: a FilterChip for each mode, keeping its own state. */
const TOP_BAR_FILTERS = MODES.map((mode) => (
  <FilterChip key={mode.label} defaultSelected={mode.on} count={mode.count}>
    {mode.label}
  </FilterChip>
))

/** The top bar's tools as Mylder writes them: the language link and the About button. */
const TOP_BAR_TOOLS = (
  <>
    <LinkButton href="#" hrefLang="da" lang="da" variant="outline" size="small">
      Dansk
    </LinkButton>
    <IconButton label="About Mylder" size="large">
      <PackageIcon name="info" />
    </IconButton>
  </>
)

export const patternPreviews: Previews = {
  DetailHeader: (props) => (
    <DetailHeader {...(props?.variant === 'stop' ? STATION_HEADER : BUS_HEADER)} {...props} />
  ),
  DetailPanel: (props) => <DetailPanelPreview {...props} />,
  StopTimeline: (props) => <StopTimeline {...STOG_TRIP} {...props} />,
  DisruptionCard: (props) => <DisruptionCard {...DISRUPTION} {...props} />,
  DataStatePanel: (props) => (
    <DataStatePanelPreview errorIcon={<PackageIcon name="signal-off" />} {...props} />
  ),
  DayProfileChart: (props) => <DayProfileChart {...DAY_PROFILE} {...props} />,
  ScaleBar: (props) => <ScaleBar metersPerPixel={METERS_PER_PIXEL} {...props} />,
  KioskBar: (props) => <KioskBar {...KIOSK} {...props} />,
  DepartureRow: (props) => <DepartureRow {...DEPARTURE} {...props} />,
  ReportStrip: (props) => <ReportStrip counts={REPORT_COUNTS} {...props} />,
  DataStateKey: (props) => <DataStateKey {...DATA_STATE_KEY} {...props} />,
  VehicleTable: (props) => <VehicleTable vehicles={VEHICLES} aria-label="Vehicles" {...props} />,
  SourceLine: (props) => <SourceLine sources={SOURCES} {...props} />,
  TopBar: (props) => (
    <TopBar
      brandHref="#"
      time={TOP_BAR_TIME}
      filters={TOP_BAR_FILTERS}
      tools={TOP_BAR_TOOLS}
      {...props}
    />
  ),
}
