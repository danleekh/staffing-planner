import { ReactNode } from "react";

type SpanCellProps = {
  span: number;
  hasBar: boolean;
  className?: string;
  renderContent?: () => ReactNode;
};

export default function SpanCell({
  span,
  hasBar,
  className,
  renderContent,
}: SpanCellProps) {
  if (hasBar) {
    return (
      <td className={className} colSpan={span}>
        {renderContent ? renderContent() : null}
      </td>
    );
  }

  return <td colSpan={span} />;
}
