import { useRef, useState } from "react";
import { Eye, EyeOff, Plus, RotateCcw, ShieldCheck, X } from "lucide-react";
import { useTranslations } from "use-intl";
import Layout from "../../components/layout";
import RelatedTools from "../../components/related-tools";
import DescriptionSection from "../../components/description-section";
import { ControlDeck, WorkbenchFrame } from "../../components/workbench";
import { Button } from "../../components/ui/button";
import { CopyButton } from "../../components/ui/copy-btn";
import {
  StyledInput,
  StyledSelect,
  StyledCheckbox,
} from "../../components/ui/input";
import {
  buildConnections,
  defaultPort,
  engines,
  parseConnection,
  type Connection,
  type Engine,
} from "../../libs/connection-string";
import TlsGuide, { useTlsOptions } from "./tls-guide";
import EscapingReference from "./escaping-reference";

type Form = Omit<Connection, "params"> & {
  params: { id: number; key: string; value: string }[];
};

function defaults(engine: Engine): Form {
  const config = engines[engine];
  return {
    engine,
    host: "localhost",
    port: config.port,
    tls: config.modes[0],
    database:
      engine === "redis" ? "0" : engine === "clickhouse" ? "default" : "mydb",
    username:
      engine === "redis" || engine === "clickhouse" ? "default" : "user",
    password: "",
    params: [],
  };
}

function errorKey(error: unknown): string {
  return error instanceof Error && !(error instanceof URIError)
    ? error.message
    : "syntax";
}

function generate(form: Form) {
  try {
    return { outputs: buildConnections(form), error: "" };
  } catch (error) {
    return { outputs: [], error: errorKey(error) };
  }
}

function VisibilityButton({
  visible,
  label,
  onToggle,
}: {
  visible: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="absolute right-0 bottom-0 flex h-9 w-10 cursor-pointer items-center justify-center text-fg-muted hover:text-fg-primary"
      aria-label={label}
      title={label}
      onClick={onToggle}
    >
      {visible ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );
}

function Parameters({
  rows,
  onChange,
  onAdd,
}: {
  rows: Form["params"];
  onChange: (next: Form["params"]) => void;
  onAdd: () => void;
}) {
  const t = useTranslations("connection-string");
  return (
    <div className="space-y-2 border-t border-border-grid pt-3">
      <div className="flex items-center justify-between gap-1">
        <h2 className="text-[0.875rem] font-semibold">{t("params")}</h2>
        <Button size="sm" variant="secondary" onClick={onAdd}>
          <Plus size={14} />
          {t("add")}
        </Button>
      </div>
      {rows.map((row, index) => (
        <div
          key={row.id}
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2"
        >
          {(["key", "value"] as const).map((field) => (
            <StyledInput
              key={field}
              aria-label={t(field + "Label", { n: index + 1 })}
              placeholder={t(field)}
              autoComplete="off"
              spellCheck={false}
              value={row[field]}
              onChange={(event) =>
                onChange(
                  rows.map((item) =>
                    item.id === row.id
                      ? { ...item, [field]: event.target.value }
                      : item,
                  ),
                )
              }
            />
          ))}
          <Button
            variant="ghost"
            size="sm"
            className="px-2! hover:text-danger"
            aria-label={t("remove", { n: index + 1 })}
            onClick={() => onChange(rows.filter((item) => item.id !== row.id))}
          >
            <X size={16} />
          </Button>
        </div>
      ))}
    </div>
  );
}

function Results({ form, visible }: { form: Form; visible: boolean }) {
  const t = useTranslations("connection-string");
  const { outputs, error } = generate(form);
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {t("errors." + error)}
        </p>
      )}
      {outputs.map(({ label, value, redacted }) => (
        <section
          key={label}
          className="overflow-hidden rounded-[3px] border border-border-grid"
        >
          <div className="flex flex-wrap items-center justify-between gap-1 border-b border-border-grid bg-bg-plate px-2 py-1.5">
            <h3 className="px-1 font-mono text-[0.8125rem] font-semibold">
              {label}
            </h3>
            <div className="flex flex-wrap items-center gap-1">
              <CopyButton
                getContent={() => redacted}
                label={t("redactedButton")}
                ariaLabel={t("redacted", { format: label })}
                variant="ghost"
              />
              <CopyButton
                getContent={() => value}
                label={t("fullButton")}
                ariaLabel={t("full", { format: label })}
              />
            </div>
          </div>
          <code className="buffer-well block min-h-16 whitespace-pre-wrap px-3 py-3 text-[0.875rem] leading-relaxed select-all [overflow-wrap:anywhere]">
            {visible ? value : redacted}
          </code>
        </section>
      ))}
      {form.engine === "clickhouse" && outputs.length === 1 && (
        <p className="text-sm text-warning">{t("httpOnly")}</p>
      )}
      {form.engine === "mariadb" && outputs.length === 1 && (
        <p className="text-sm text-warning">
          {t(outputs[0].label === "JDBC" ? "jdbcOnly" : "uriOnly")}
        </p>
      )}
    </>
  );
}

export default function ConnectionStringPage() {
  const t = useTranslations("connection-string");
  const [form, setForm] = useState(() => defaults("postgresql"));
  const [visible, setVisible] = useState(false);
  const [sourceVisible, setSourceVisible] = useState(false);
  const [source, setSource] = useState("");
  const [status, setStatus] = useState("");
  const nextId = useRef(0);
  const { engine, tls } = form;
  const tlsOptions = useTlsOptions(engine, form.srv);

  function selectTls(next: string) {
    if (next === tls) return;
    update({
      tls: next,
      port:
        form.port === defaultPort(engine, tls)
          ? defaultPort(engine, next)
          : form.port,
    });
  }

  function update(change: Partial<Form>) {
    setForm({ ...form, ...change });
    setStatus("");
  }

  function replace(next: Form) {
    setForm(next);
    setVisible(false);
    setSource("");
    setSourceVisible(false);
    setStatus("");
  }

  function parse() {
    try {
      const parsed = parseConnection(source);
      replace({
        ...parsed,
        params: parsed.params.map((p) => ({ ...p, id: nextId.current++ })),
      });
      setStatus("parsed");
    } catch (error) {
      setStatus(errorKey(error));
    }
  }

  function field(name: "host" | "port" | "database" | "username" | "password") {
    const secret = name === "password";
    return (
      <StyledInput
        label={t(name === "database" && engine === "redis" ? "index" : name)}
        type={secret && !visible ? "password" : "text"}
        inputMode={name === "port" ? "numeric" : undefined}
        autoComplete={secret ? "new-password" : "off"}
        spellCheck={false}
        placeholder={
          name === "port" && form.srv
            ? "SRV"
            : name === "host" || name === "port"
              ? undefined
              : t("optional")
        }
        disabled={name === "port" && form.srv}
        value={form[name]}
        className={secret ? "pr-10" : ""}
        onChange={(e) => update({ [name]: e.target.value })}
      />
    );
  }

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-8">
        <WorkbenchFrame>
          <div className="space-y-2 border-b border-border-grid bg-bg-plate px-3 py-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <label
                htmlFor="connection-source"
                className="col-span-2 text-[0.8125rem] font-medium text-fg-secondary sm:col-span-1"
              >
                {t("paste")}
              </label>
              <div className="relative min-w-0">
                <StyledInput
                  id="connection-source"
                  placeholder={t("hint")}
                  autoComplete="off"
                  spellCheck={false}
                  type={sourceVisible ? "text" : "password"}
                  className="pr-10"
                  value={source}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" || !source) return;
                    const { isComposing, keyCode } = e.nativeEvent;
                    if (isComposing || keyCode === 229) return;
                    parse();
                  }}
                  onChange={(e) => {
                    setSource(e.target.value);
                    if (!e.target.value) setSourceVisible(false);
                    setStatus("");
                  }}
                />
                <VisibilityButton
                  visible={sourceVisible}
                  label={t(sourceVisible ? "hideSource" : "showSource")}
                  onToggle={() => setSourceVisible(!sourceVisible)}
                />
              </div>
              <Button onClick={parse} disabled={!source}>
                {t("parse")}
              </Button>
            </div>
            {status &&
              (status === "parsed" ? (
                <p role="status" className="text-sm text-success">
                  {t("parsed")}
                </p>
              ) : (
                <p role="alert" className="text-sm text-danger">
                  {t("errors." + status)}
                </p>
              ))}
          </div>
          <ControlDeck>
            <div className="grid w-full grid-cols-1 gap-3 min-[23.75rem]:grid-cols-[minmax(0,1fr)_minmax(11rem,1fr)] sm:w-[26rem]">
              <StyledSelect
                label={t("engine")}
                value={engine}
                onChange={(e) => {
                  const type = e.target.value as Engine;
                  const initial = defaults(type);
                  replace({
                    ...form,
                    engine: type,
                    srv: false,
                    port: initial.port,
                    tls: initial.tls,
                    database:
                      type === "redis" ||
                      engine === "redis" ||
                      form.database === defaults(engine).database
                        ? initial.database
                        : form.database,
                    username:
                      form.username === defaults(engine).username
                        ? initial.username
                        : form.username,
                  });
                }}
              >
                {Object.entries(engines).map(([key, config]) => (
                  <option value={key} key={key}>
                    {config.name}
                  </option>
                ))}
              </StyledSelect>
              <StyledSelect
                label={t("tls")}
                value={tls}
                aria-describedby="tls-description"
                onChange={(event) => selectTls(event.target.value)}
              >
                {tlsOptions.map(({ value, label }) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </StyledSelect>
            </div>
            {engine === "mongodb" && (
              <StyledCheckbox
                className="min-h-[2.1875rem] self-end"
                label={t("srv")}
                checked={!!form.srv}
                onChange={(e) =>
                  update({
                    srv: e.target.checked,
                    port: e.target.checked ? "" : engines.mongodb.port,
                  })
                }
              />
            )}
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={() => replace(defaults(engine))}
            >
              <RotateCcw size={14} />
              {t("reset")}
            </Button>
          </ControlDeck>
          <TlsGuide options={tlsOptions} selected={tls} onSelect={selectTls} />
          <div className="grid md:grid-cols-2">
            <div className="min-w-0 space-y-3.5 border-b border-border-grid bg-bg-plate p-4 md:border-r md:border-b-0">
              <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
                {field("host")}
                {field("port")}
              </div>
              {field("database")}
              {field("username")}
              <div className="relative">
                {field("password")}
                <VisibilityButton
                  visible={visible}
                  label={t(visible ? "hide" : "show")}
                  onToggle={() => setVisible(!visible)}
                />
              </div>
              <Parameters
                rows={form.params}
                onChange={(params) => update({ params })}
                onAdd={() =>
                  update({
                    params: [
                      ...form.params,
                      { key: "", value: "", id: nextId.current++ },
                    ],
                  })
                }
              />
            </div>
            <div className="min-w-0 space-y-3 bg-bg-readout p-4">
              <h2 className="flex items-center gap-2 text-[0.875rem] font-semibold">
                <span
                  className="h-1.5 w-1.5 bg-signal-accent"
                  aria-hidden="true"
                />
                {t("output")}
              </h2>
              <Results form={form} visible={visible} />
              <p className="text-[0.8125rem] leading-relaxed text-fg-muted">
                {t("copyNote")}
              </p>
            </div>
          </div>
          <p className="flex items-center gap-2 border-t border-border-grid bg-bg-plate px-4 py-2 text-[0.8125rem] text-fg-muted">
            <ShieldCheck size={15} className="shrink-0 text-success" />
            {t("local")}
          </p>
        </WorkbenchFrame>
        <EscapingReference engine={engine} />
        <RelatedTools currentTool="connection-string" compact />
        <DescriptionSection namespace="connection-string" />
      </div>
    </Layout>
  );
}
