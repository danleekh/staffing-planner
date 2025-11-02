import { ReactElement, ReactNode } from "react";

export type SpanCellRenderArgs = {
  span: number;
  hasBar: boolean;
  defaultBlank: () => ReactNode;
};

type SpanCellProps = {
  span: number;
  hasBar: boolean;
  barClassName?: string;
  blankClassName?: string;
  render?: (args: SpanCellRenderArgs) => ReactNode;
  blankRender?: () => ReactNode;
};

export default function SpanCell({
  span,
  hasBar,
  barClassName,
  blankClassName,
  render,
  blankRender,
}: SpanCellProps): ReactElement {
  const blank =
    blankRender ?? (() => <span className="blank-placeholder">&nbsp;</span>);

  if (hasBar) {
    return (
      <td className={barClassName} colSpan={span}>
        {render ? render({ span, hasBar, defaultBlank: blank }) : null}
      </td>
    );
  }

  return (
    <td className={blankClassName} colSpan={span}>
      {blank()}
    </td>
  );
}
