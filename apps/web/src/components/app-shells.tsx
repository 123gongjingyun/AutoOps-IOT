import { Fragment, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";

export const PagePurposeStrip = ({ children }: { children: ReactNode }) => (
  <section className="page-purpose-strip">
    <span className="field-label">页面定位</span>
    <p>{children}</p>
  </section>
);

export type FlowTone = "insight" | "govern" | "analysis" | "alert" | "cmdb" | "knowledge" | "closure";

export type FlowStep = {
  index: string;
  shortLabel: string;
  code: string;
  title: string;
  summary: string;
  actionLabel: string;
  to: string;
  tone: FlowTone;
};

export const FlowSequenceCard = ({
  steps,
  activeTone,
  className,
}: {
  steps: FlowStep[];
  activeTone?: FlowTone;
  className?: string;
}) => (
  <section className={`panel incident-detail-full-span incident-sequence-flow-panel${className ? ` ${className}` : ""}`}>
    <div className="incident-sequence-tags" aria-label="页面处理顺序">
      {steps.map((step, index) => (
        <Fragment key={`${step.index}-${step.code}`}>
          <div
            className={`incident-sequence-tag incident-sequence-tag-${step.tone}${
              activeTone === step.tone ? " incident-sequence-tag-active" : ""
            }`}
          >
            <span>{step.index}</span>
            <strong>
              {step.shortLabel}
              <em>{step.code}</em>
            </strong>
          </div>
          {index < steps.length - 1 ? <span className="incident-sequence-tag-arrow" aria-hidden="true">→</span> : null}
        </Fragment>
      ))}
    </div>

    <div className="incident-sequence-detail-list">
      {steps.map((step) => (
        <article
          key={`detail-${step.index}-${step.code}`}
          className={`incident-sequence-detail incident-sequence-detail-${step.tone}${
            activeTone === step.tone ? " incident-sequence-detail-active" : ""
          }`}
        >
          <div className="incident-sequence-row">
            <div className="incident-sequence-copy">
              <div className="incident-sequence-head">
                <span className="alert-section-index incident-sequence-index">{step.index}</span>
                <div>
                  <strong>
                    {step.title}
                    <span className={`incident-inline-type incident-inline-type-${step.tone}`}>{step.code}</span>
                  </strong>
                </div>
              </div>
              <p>{step.summary}</p>
            </div>
            <div className="inline-actions incident-card-actions">
              <Link
                className={`ghost-button incident-link-button${
                  activeTone === step.tone ? " incident-link-button-active" : ""
                }`}
                to={step.to}
              >
                {step.actionLabel}
              </Link>
            </div>
          </div>
        </article>
      ))}
    </div>
  </section>
);

const eventCenterNavItems = [
  { to: "/events", label: "治理总览", description: "统一查看事件治理入口与标准事件结果。" },
  { to: "/events/raw", label: "原始事件", description: "核对接入后的原始报文与解析状态。" },
  { to: "/events/mapping", label: "映射规则", description: "维护标准化、资源匹配和团队路由规则。" },
  { to: "/events/debug", label: "调试回放", description: "解释事件为何命中当前规则与结果。" },
] as const;

export const EventCenterShell = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <div className="event-center-layout">
    <section className="panel event-center-shell">
      <div className="event-center-shell-copy">
        <p className="eyebrow">Event Center</p>
        <h2>{title}</h2>
        <p className="muted">{description}</p>
      </div>
      <nav className="event-center-subnav">
        {eventCenterNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/events"}
            className={({ isActive }) => `event-center-tab${isActive ? " event-center-tab-active" : ""}`}
          >
            <strong>{item.label}</strong>
            <span>{item.description}</span>
          </NavLink>
        ))}
      </nav>
    </section>
    {children}
  </div>
);

export const PlaceholderPage = ({ title, description }: { title: string; description: string }) => (
  <section className="panel">
    <h2>{title}</h2>
    <p>{description}</p>
    <p className="muted">当前页面作为第一波平台壳占位，后续会按任务树逐步替换为真实业务页面。</p>
  </section>
);
