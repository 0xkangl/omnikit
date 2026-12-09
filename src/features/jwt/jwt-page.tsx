import { useState, useEffect, useRef, useId } from "react";
import { useTranslations } from "use-intl";
import { Eraser } from "lucide-react";

import JsonView from "../../components/json-view";
import Layout from "../../components/layout";
import { NeonTabs } from "../../components/ui/tabs";
import { StyledSelect } from "../../components/ui/input";
import { CopyButton } from "../../components/ui/copy-btn";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import {
  WorkbenchFrame,
  ControlDeck,
  PaneFrame,
  MicroButton,
} from "../../components/workbench";
import DescriptionSection from "../../components/description-section";
import { showToast } from "../../libs/toast";
import { omniKitJsonTheme } from "../../libs/json-view-theme";
import {
  decode as decodeToken,
  verify as verifyToken,
  encode as encodeToken,
  JWT_ALGORITHMS,
  ALL_ALGORITHMS,
  type JwtAlgorithm,
  type VerifyResult,
} from "../../libs/jwt/main";
import RelatedTools from "../../components/related-tools";

const DEFAULT_ALGORITHM: JwtAlgorithm = "HS256";
const DEFAULT_HEADER = '{"alg": "HS256", "typ": "JWT"}';
const DEFAULT_PAYLOAD = '{"sub": "1234567890", "name": "John Doe", "iat": 1516239022}';

function isAsymmetric(alg: JwtAlgorithm): boolean {
  return !alg.startsWith("H");
}

function getKeyPlaceholder(
  alg: JwtAlgorithm,
  tab: "decode" | "encode",
  t: (key: string) => string
): string {
  if (alg.startsWith("H")) return t("secretPlaceholder");
  return tab === "decode" ? t("pemPublicPlaceholder") : t("pemPrivatePlaceholder");
}

// --- Decode Tab ---

function DecodeTab({
  token,
  setToken,
  decodedHeader,
  decodedPayload,
  signatureBase64Url,
  decodeError,
}: {
  token: string;
  setToken: (v: string) => void;
  decodedHeader: Record<string, unknown> | null;
  decodedPayload: Record<string, unknown> | null;
  signatureBase64Url: string;
  decodeError: string;
}) {
  const t = useTranslations("jwt");
  const tc = useTranslations("common");
  const tokenInputId = useId();
  const verifyKeyId = useId();
  const [algorithm, setAlgorithm] = useState<JwtAlgorithm>(DEFAULT_ALGORITHM);
  const [signingKey, setSigningKey] = useState("");
  const [verification, setVerification] = useState<{
    token: string;
    key: string;
    algorithm: JwtAlgorithm;
    result: VerifyResult;
  } | null>(null);
  const verifyAttempt = useRef(0);

  /* eslint-disable react-hooks/set-state-in-effect -- synchronize the algorithm with the decoded header */
  useEffect(() => {
    if (decodedHeader) {
      const headerAlg = decodedHeader.alg as string;
      if (ALL_ALGORITHMS.includes(headerAlg as JwtAlgorithm)) {
        setAlgorithm(headerAlg as JwtAlgorithm);
      }
    }
  }, [decodedHeader]);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function handleVerify() {
    const attempt = ++verifyAttempt.current;
    setVerification(null);
    const result = await verifyToken(token.trim(), signingKey, algorithm);
    if (verifyAttempt.current === attempt) {
      setVerification({ token, key: signingKey, algorithm, result });
    }
  }

  const verifyResult =
    verification?.token === token &&
    verification.key === signingKey &&
    verification.algorithm === algorithm
      ? verification.result
      : null;

  const trimmedToken = token.trim();
  const tokenParts = trimmedToken ? trimmedToken.split(".") : [];
  const hasThreeParts = tokenParts.length === 3 && !decodeError;

  return (
    <WorkbenchFrame>
      <div className="grid min-w-0 grid-cols-1 gap-px lg:grid-cols-2 [&>*]:min-w-0">
        <PaneFrame
          label={t("tabDecode")}
          htmlFor={tokenInputId}
          variant="input"
          active={Boolean(trimmedToken)}
          meta={trimmedToken ? `${trimmedToken.length} chars` : undefined}
          actions={
            <>
              <CopyButton getContent={() => token} />
              {token && (
                <MicroButton
                  danger
                  title={tc("clear")}
                  onClick={() => {
                    setToken("");
                    showToast(tc("cleared"), "success", 2000);
                  }}
                >
                  <Eraser size={14} aria-hidden="true" />
                  {tc("clear")}
                </MicroButton>
              )}
            </>
          }
          footer={
            decodeError ? (
              <p className="text-[0.8125rem] text-danger">{t(decodeError)}</p>
            ) : hasThreeParts ? (
              <div className="font-mono text-[0.8125rem] leading-relaxed break-all">
                <span className="text-signal-accent">{tokenParts[0]}</span>
                <span className="text-fg-muted">.</span>
                <span className="text-info">{tokenParts[1]}</span>
                <span className="text-fg-muted">.</span>
                <span className="text-success">{tokenParts[2]}</span>
              </div>
            ) : undefined
          }
        >
          <textarea
            id={tokenInputId}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder={t("encodedPlaceholder")}
            rows={10}
            className="min-h-[14rem] w-full flex-1 resize-y bg-transparent px-3 py-2.5 font-mono text-[0.875rem] leading-relaxed text-fg-primary placeholder:text-fg-muted focus:outline-none"
          />
        </PaneFrame>

        <div className="grid min-w-0 grid-cols-1 gap-px [&>*]:min-w-0">
          <PaneFrame
            label={t("header")}
            variant="output"
            meta={decodedHeader?.alg ? String(decodedHeader.alg) : undefined}
            actions={
              <CopyButton
                getContent={() => (decodedHeader ? JSON.stringify(decodedHeader, null, 2) : "")}
              />
            }
          >
            {decodedHeader ? (
              <div className="overflow-x-auto bg-bg-readout p-3">
                <JsonView value={decodedHeader} style={omniKitJsonTheme} />
              </div>
            ) : (
              <div className="bg-bg-readout px-3 py-4 font-mono text-[0.8125rem] text-fg-muted">
                —
              </div>
            )}
          </PaneFrame>

          <PaneFrame
            label={t("payload")}
            variant="output"
            actions={
              <CopyButton
                getContent={() => (decodedPayload ? JSON.stringify(decodedPayload, null, 2) : "")}
              />
            }
          >
            {decodedPayload ? (
              <div className="overflow-x-auto bg-bg-readout p-3">
                <JsonView value={decodedPayload} style={omniKitJsonTheme} />
              </div>
            ) : (
              <div className="bg-bg-readout px-3 py-4 font-mono text-[0.8125rem] text-fg-muted">
                —
              </div>
            )}
          </PaneFrame>

          <PaneFrame
            label={t("verifySection")}
            htmlFor={verifyKeyId}
            variant="input"
            meta={algorithm}
            actions={
              signingKey ? (
                <MicroButton
                  danger
                  title={tc("clear")}
                  onClick={() => {
                    setSigningKey("");
                    showToast(tc("cleared"), "success", 2000);
                  }}
                >
                  <Eraser size={14} aria-hidden="true" />
                  {tc("clear")}
                </MicroButton>
              ) : undefined
            }
          >
            {signatureBase64Url && (
              <div className="flex items-center justify-between gap-2 border-b border-border-grid bg-bg-plate px-3 py-2">
                <div className="min-w-0 flex-1">
                  <span className="mr-2 text-[0.8125rem] font-medium text-fg-secondary">
                    {t("signature")}
                  </span>
                  <span className="font-mono text-[0.8125rem] text-success break-all">
                    {signatureBase64Url}
                  </span>
                </div>
                <CopyButton getContent={() => signatureBase64Url} />
              </div>
            )}

            <div className="space-y-3 p-3">
              <div>
                <label
                  htmlFor={verifyKeyId}
                  className="mb-1 block text-[0.8125rem] font-medium text-fg-secondary"
                >
                  {t("secretOrPublicKey")}
                </label>
                <textarea
                  id={verifyKeyId}
                  value={signingKey}
                  onChange={(e) => setSigningKey(e.target.value)}
                  placeholder={getKeyPlaceholder(algorithm, "decode", t)}
                  rows={3}
                  className="w-full resize-y rounded-[3px] border border-border-control bg-bg-readout px-3 py-2 font-mono text-[0.875rem] text-fg-primary placeholder:text-fg-muted buffer-well transition-[border-color,box-shadow] duration-100 focus:border-signal-accent focus:shadow-input-focus focus:outline-none"
                />
                {isAsymmetric(algorithm) && (
                  <p className="mt-1.5 text-[0.8125rem] text-fg-muted">{t("pemHint")}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="w-32">
                  <StyledSelect
                    aria-label={t("algorithm")}
                    value={algorithm}
                    onChange={(e) => setAlgorithm(e.target.value as JwtAlgorithm)}
                    className="py-1 font-mono text-[0.8125rem]"
                  >
                    {JWT_ALGORITHMS.map((group) => (
                      <optgroup key={group.group} label={group.group}>
                        {group.algos.map((alg) => (
                          <option key={alg} value={alg}>
                            {alg}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </StyledSelect>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleVerify}
                  disabled={!trimmedToken || !signingKey.trim()}
                >
                  {t("verify")}
                </Button>
              </div>

              <div role="status">
                {verifyResult && (
                  <div className="flex flex-wrap gap-2">
                    {verifyResult.signature === "verified" && (
                      <Badge variant="success">{t("verifySuccess")}</Badge>
                    )}
                    {verifyResult.expiration && (
                      <Badge
                        variant={verifyResult.expiration === "unexpired" ? "success" : "danger"}
                      >
                        {t(`expiration.${verifyResult.expiration}`)}
                      </Badge>
                    )}
                    {verifyResult.notBefore && (
                      <Badge variant={verifyResult.notBefore === "active" ? "success" : "danger"}>
                        {t(`notBefore.${verifyResult.notBefore}`)}
                      </Badge>
                    )}
                    {verifyResult.error && <Badge variant="danger">{t(verifyResult.error)}</Badge>}
                  </div>
                )}
              </div>
            </div>
          </PaneFrame>
        </div>
      </div>
    </WorkbenchFrame>
  );
}

// --- Encode Tab ---

function EncodeTab() {
  const t = useTranslations("jwt");
  const tc = useTranslations("common");
  const algSelectId = useId();
  const headerId = useId();
  const payloadId = useId();
  const keyId = useId();
  const [algorithm, setAlgorithm] = useState<JwtAlgorithm>(DEFAULT_ALGORITHM);
  const [headerText, setHeaderText] = useState(DEFAULT_HEADER);
  const [payloadText, setPayloadText] = useState(DEFAULT_PAYLOAD);
  const [signingKey, setSigningKey] = useState("");
  const [generatedToken, setGeneratedToken] = useState("");
  const [encodeError, setEncodeError] = useState("");

  /* eslint-disable react-hooks/set-state-in-effect -- clear stale result when inputs change */
  useEffect(() => {
    setGeneratedToken("");
    setEncodeError("");
  }, [algorithm, headerText, payloadText, signingKey]);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function handleGenerate() {
    setEncodeError("");

    let header: Record<string, unknown>;
    try {
      header = JSON.parse(headerText);
    } catch {
      showToast(t("errors.invalidJson", { field: t("headerLabel") }), "danger", 3000);
      return;
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(payloadText);
    } catch {
      showToast(t("errors.invalidJson", { field: t("payloadLabel") }), "danger", 3000);
      return;
    }

    const result = await encodeToken(header, payload, signingKey, algorithm);
    if (result.error) {
      setEncodeError(t(result.error));
      setGeneratedToken("");
    } else {
      setGeneratedToken(result.token);
      setEncodeError("");
      showToast(tc("generated"), "success", 2000);
    }
  }

  function handleAlgorithmChange(newAlg: JwtAlgorithm) {
    setAlgorithm(newAlg);
    try {
      const header = JSON.parse(headerText);
      header.alg = newAlg;
      setHeaderText(JSON.stringify(header));
    } catch {
      // Header is invalid JSON — just update the algorithm dropdown
    }
  }

  return (
    <WorkbenchFrame>
      <ControlDeck>
        <div className="flex items-center gap-2">
          <label
            htmlFor={algSelectId}
            className="text-[0.8125rem] font-medium text-fg-secondary whitespace-nowrap"
          >
            {t("algorithm")}
          </label>
          <div className="w-32">
            <StyledSelect
              id={algSelectId}
              value={algorithm}
              onChange={(e) => handleAlgorithmChange(e.target.value as JwtAlgorithm)}
              className="py-1 font-mono text-[0.8125rem]"
            >
              {JWT_ALGORITHMS.map((group) => (
                <optgroup key={group.group} label={group.group}>
                  {group.algos.map((alg) => (
                    <option key={alg} value={alg}>
                      {alg}
                    </option>
                  ))}
                </optgroup>
              ))}
            </StyledSelect>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={handleGenerate}
            disabled={!headerText.trim() || !payloadText.trim() || !signingKey.trim()}
          >
            {t("generate")}
          </Button>
          <CopyButton
            getContent={() => generatedToken}
            alwaysShow
            label={tc("copy")}
            size="sm"
            timeout={2000}
          />
          <MicroButton
            danger
            onClick={() => {
              setHeaderText(JSON.stringify({ alg: algorithm, typ: "JWT" }));
              setPayloadText("{}");
              setSigningKey("");
              setGeneratedToken("");
              setEncodeError("");
              showToast(tc("cleared"), "success", 2000);
            }}
          >
            <Eraser size={14} aria-hidden="true" />
            {tc("clear")}
          </MicroButton>
        </div>
      </ControlDeck>

      <div className="grid min-w-0 grid-cols-1 gap-px lg:grid-cols-2 [&>*]:min-w-0">
        <div className="grid min-w-0 grid-cols-1 gap-px [&>*]:min-w-0">
          <PaneFrame
            label={t("headerLabel")}
            htmlFor={headerId}
            variant="input"
            actions={
              <>
                <CopyButton getContent={() => headerText} />
                <MicroButton
                  title={tc("clear")}
                  onClick={() => {
                    setHeaderText(JSON.stringify({ alg: algorithm, typ: "JWT" }));
                    showToast(tc("cleared"), "success", 2000);
                  }}
                >
                  <Eraser size={14} aria-hidden="true" />
                </MicroButton>
              </>
            }
          >
            <textarea
              id={headerId}
              value={headerText}
              onChange={(e) => setHeaderText(e.target.value)}
              rows={3}
              className="w-full flex-1 resize-y bg-transparent px-3 py-2.5 font-mono text-[0.875rem] text-fg-primary focus:outline-none"
            />
          </PaneFrame>

          <PaneFrame
            label={t("payloadLabel")}
            htmlFor={payloadId}
            variant="input"
            actions={
              <>
                <CopyButton getContent={() => payloadText} />
                <MicroButton
                  title={tc("clear")}
                  onClick={() => {
                    setPayloadText("{}");
                    showToast(tc("cleared"), "success", 2000);
                  }}
                >
                  <Eraser size={14} aria-hidden="true" />
                </MicroButton>
              </>
            }
          >
            <textarea
              id={payloadId}
              value={payloadText}
              onChange={(e) => setPayloadText(e.target.value)}
              rows={6}
              className="w-full flex-1 resize-y bg-transparent px-3 py-2.5 font-mono text-[0.875rem] text-fg-primary focus:outline-none"
            />
          </PaneFrame>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-px [&>*]:min-w-0">
          <PaneFrame
            label={t("secretOrPrivateKey")}
            htmlFor={keyId}
            variant="input"
            actions={
              <>
                <CopyButton getContent={() => signingKey} />
                {signingKey && (
                  <MicroButton
                    danger
                    title={tc("clear")}
                    onClick={() => {
                      setSigningKey("");
                      showToast(tc("cleared"), "success", 2000);
                    }}
                  >
                    <Eraser size={14} aria-hidden="true" />
                  </MicroButton>
                )}
              </>
            }
            footer={
              isAsymmetric(algorithm) ? (
                <p className="text-[0.8125rem] text-fg-muted">{t("pemHint")}</p>
              ) : undefined
            }
          >
            <textarea
              id={keyId}
              value={signingKey}
              onChange={(e) => setSigningKey(e.target.value)}
              placeholder={getKeyPlaceholder(algorithm, "encode", t)}
              rows={4}
              className="w-full flex-1 resize-y bg-transparent px-3 py-2.5 font-mono text-[0.875rem] text-fg-primary placeholder:text-fg-muted focus:outline-none"
            />
          </PaneFrame>

          <PaneFrame
            label={t("generatedToken")}
            variant="output"
            meta={generatedToken ? `${generatedToken.length} chars` : undefined}
            footer={
              encodeError ? (
                <p className="text-[0.8125rem] text-danger">{encodeError}</p>
              ) : undefined
            }
          >
            {generatedToken ? (
              <textarea
                value={generatedToken}
                readOnly
                rows={5}
                aria-label={t("generatedToken")}
                className="w-full flex-1 resize-y bg-bg-readout px-3 py-2.5 font-mono text-[0.875rem] leading-relaxed text-fg-primary focus:outline-none"
              />
            ) : (
              <div className="flex flex-1 items-center bg-bg-readout px-3 py-6 font-mono text-[0.8125rem] text-fg-muted">
                —
              </div>
            )}
          </PaneFrame>
        </div>
      </div>
    </WorkbenchFrame>
  );
}

// --- Page ---

export default function JwtPage() {
  const t = useTranslations("jwt");

  const [token, setToken] = useState("");
  const [decodedHeader, setDecodedHeader] = useState<Record<string, unknown> | null>(null);
  const [decodedPayload, setDecodedPayload] = useState<Record<string, unknown> | null>(null);
  const [signatureBase64Url, setSignatureBase64Url] = useState("");
  const [decodeError, setDecodeError] = useState("");

  /* eslint-disable react-hooks/set-state-in-effect -- debounced async decode is a legitimate external sync */
  useEffect(() => {
    const trimmed = token.trim();
    if (!trimmed) {
      setDecodedHeader(null);
      setDecodedPayload(null);
      setSignatureBase64Url("");
      setDecodeError("");
      return;
    }

    const timer = setTimeout(() => {
      const result = decodeToken(trimmed);
      if (!result) {
        setDecodeError("errors.invalidJwt");
        setDecodedHeader(null);
        setDecodedPayload(null);
        setSignatureBase64Url("");
      } else {
        setDecodeError("");
        setDecodedHeader(result.header);
        setDecodedPayload(result.payload);
        setSignatureBase64Url(result.signatureBase64Url);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [token]);
  /* eslint-enable react-hooks/set-state-in-effect */

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 pb-6">
        <NeonTabs
          tabs={[
            {
              label: t("tabDecode"),
              content: (
                <DecodeTab
                  token={token}
                  setToken={setToken}
                  decodedHeader={decodedHeader}
                  decodedPayload={decodedPayload}
                  signatureBase64Url={signatureBase64Url}
                  decodeError={decodeError}
                />
              ),
            },
            {
              label: t("tabEncode"),
              content: <EncodeTab />,
            },
          ]}
        />

        <RelatedTools currentTool="jwt" />
        <DescriptionSection namespace="jwt" />
      </div>
    </Layout>
  );
}
