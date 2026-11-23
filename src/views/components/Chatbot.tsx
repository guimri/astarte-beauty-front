/* RNF0044-IA - chatbot de recomendação personalizada (perfil cliente).
   item 1: recomendações do modelo treinado com as vendas, o feedback e as preferências;
   item 2: busca de produtos, dúvidas e sugestões, com respostas da IA generativa (Gemini);
   item 3: cada resposta pode ser avaliada como útil ou não útil, e a avaliação é
   registrada no backend e usada no treinamento do modelo. */

import { useRef, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, ThumbsDown, ThumbsUp } from "lucide-react";
import { useSessionController } from "../../controllers/useSessionController";
import {
  chatApi,
  type MensagemAnterior,
  type ProdutoSugerido,
} from "../../api/chatApi";
import { mensagemDoErro } from "../../api/http";
import AstarteMark from "./AstarteMark";
import { formatBRL } from "../../utils/masks";
import "./Chatbot.css";

type Mensagem = {
  id: string;
  autor: "cliente" | "assistente";
  texto: string;
  alertaSeguranca?: string | null; // pedido que envolve risco: a IA orienta em vez de atender
  interacaoId?: string; // respostas da IA, que podem ser avaliadas
  produtos?: ProdutoSugerido[];
  preferenciasSalvas?: string[];
  erro?: boolean;
};

type Avaliacao = { util: boolean } | { erro: string };

function Chatbot() {
  const { loggedInCustomer } = useSessionController();

  /* critério da atividade: o chatbot é utilizado pelo perfil cliente */
  if (loggedInCustomer?.perfil !== "CLIENTE") {
    return null;
  }
  // conversa nova a cada cliente que entra
  return (
    <JanelaDoChat key={loggedInCustomer.id} nome={loggedInCustomer.nome} />
  );
}

function JanelaDoChat({ nome }: { nome: string }) {
  const [aberto, setAberto] = useState(false);
  const [mensagens, setMensagens] = useState<Mensagem[]>([
    {
      id: "boas-vindas",
      autor: "assistente",
      texto:
        `Olá, ${nome.split(" ")[0]}! Sou a assistente da Astarte. Posso recomendar produtos para você, ` +
        "ajudar a encontrar algo no catálogo ou tirar dúvidas sobre os produtos.",
    },
  ]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [avaliacoes, setAvaliacoes] = useState<Record<string, Avaliacao>>({});
  const fimDasMensagens = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fimDasMensagens.current?.scrollIntoView({ block: "end" });
  }, [mensagens, enviando, aberto]);

  async function enviar(event: React.FormEvent) {
    event.preventDefault();
    const pergunta = texto.trim();
    if (pergunta === "" || enviando) {
      return;
    }

    // contexto da conversa para a IA (sem a saudação e sem mensagens de erro)
    const historico: MensagemAnterior[] = mensagens
      .filter((m) => m.id !== "boas-vindas" && !m.erro)
      .map((m) => ({
        autor: m.autor,
        texto: [m.alertaSeguranca, m.texto].filter(Boolean).join("\n"),
      }));

    setMensagens((atuais) => [
      ...atuais,
      { id: crypto.randomUUID(), autor: "cliente", texto: pergunta },
    ]);
    setTexto("");
    setEnviando(true);
    try {
      const resposta = await chatApi.enviar(pergunta, historico);
      setMensagens((atuais) => [
        ...atuais,
        {
          id: resposta.interacaoId,
          autor: "assistente",
          texto: resposta.resposta,
          alertaSeguranca: resposta.alertaSeguranca,
          interacaoId: resposta.interacaoId,
          produtos: resposta.produtos,
          preferenciasSalvas: resposta.preferenciasSalvas,
        },
      ]);
    } catch (erro) {
      setMensagens((atuais) => [
        ...atuais,
        {
          id: crypto.randomUUID(),
          autor: "assistente",
          texto: mensagemDoErro(erro),
          erro: true,
        },
      ]);
    } finally {
      setEnviando(false);
    }
  }

  async function avaliar(interacaoId: string, util: boolean) {
    try {
      await chatApi.avaliar(interacaoId, util);
      setAvaliacoes((atuais) => ({ ...atuais, [interacaoId]: { util } }));
    } catch (erro) {
      setAvaliacoes((atuais) => ({
        ...atuais,
        [interacaoId]: { erro: mensagemDoErro(erro) },
      }));
    }
  }

  if (!aberto) {
    return (
      <button
        className="chatbot-toggle"
        onClick={() => setAberto(true)}
        aria-label="Abrir assistente"
        data-cy="chatbot-abrir"
      >
        <AstarteMark size={18} color="white" />
      </button>
    );
  }

  return (
    <div className="chatbot-window" data-cy="chatbot">
      <div className="chatbot-window__header">
        <div className="row" style={{ gap: "var(--space-2)" }}>
          <AstarteMark size={16} color="var(--color-gold)" />
          <strong>Assistente Astarte</strong>
        </div>
        <button
          className="chatbot-window__close"
          onClick={() => setAberto(false)}
          aria-label="Fechar"
        >
          ×
        </button>
      </div>

      <div className="chatbot-window__messages">
        {mensagens.map((mensagem) => {
          const avaliacao = mensagem.interacaoId
            ? avaliacoes[mensagem.interacaoId]
            : undefined;
          return (
            <div key={mensagem.id}>
              {mensagem.alertaSeguranca && (
                <p
                  className="chatbot-alerta"
                  role="alert"
                  data-cy="chatbot-alerta-seguranca"
                >
                  <ShieldAlert size={16} aria-hidden="true" />
                  <span>{mensagem.alertaSeguranca}</span>
                </p>
              )}

              {mensagem.texto && (
                <p
                  className={`chatbot-bubble ${mensagem.autor === "assistente" ? "chatbot-bubble--bot" : "chatbot-bubble--user"}`}
                  style={{ whiteSpace: "pre-line" }}
                  data-cy={
                    mensagem.autor === "assistente"
                      ? "chatbot-resposta"
                      : "chatbot-pergunta"
                  }
                >
                  {mensagem.texto}
                </p>
              )}

              {mensagem.produtos && mensagem.produtos.length > 0 && (
                <div className="chatbot-recommendations">
                  {mensagem.produtos.map((produto) => (
                    <Link
                      key={produto.id}
                      to={`/produtos/${produto.id}`}
                      className="chatbot-chip"
                      data-cy="chatbot-produto"
                    >
                      {produto.nome} — {formatBRL(produto.preco)}
                    </Link>
                  ))}
                </div>
              )}

              {mensagem.preferenciasSalvas &&
                mensagem.preferenciasSalvas.length > 0 && (
                  <p
                    className="chatbot-nota"
                    data-cy="chatbot-preferencias-salvas"
                  >
                    Anotei nas suas preferências:{" "}
                    {mensagem.preferenciasSalvas.join(", ")}.
                  </p>
                )}

              {mensagem.interacaoId && (
                <div className="chatbot-feedback">
                  {avaliacao === undefined || "erro" in avaliacao ? (
                    <>
                      <span className="eyebrow">Esta resposta foi útil?</span>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => avaliar(mensagem.interacaoId!, true)}
                        aria-label="Útil"
                        title="Útil"
                        data-cy="chatbot-util"
                      >
                        <ThumbsUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => avaliar(mensagem.interacaoId!, false)}
                        aria-label="Não útil"
                        title="Não útil"
                        data-cy="chatbot-nao-util"
                      >
                        <ThumbsDown size={14} />
                      </button>
                      {avaliacao && "erro" in avaliacao && (
                        <span className="chatbot-nota">{avaliacao.erro}</span>
                      )}
                    </>
                  ) : (
                    <span
                      className="eyebrow"
                      data-cy="chatbot-avaliacao-registrada"
                    >
                      Avaliação registrada:{" "}
                      {avaliacao.util ? "útil" : "não útil"}. Obrigada!
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {enviando && (
          <p
            className="chatbot-bubble chatbot-bubble--bot chatbot-digitando"
            data-cy="chatbot-digitando"
          >
            Pensando na melhor resposta...
          </p>
        )}
        <div ref={fimDasMensagens} />
      </div>

      <form onSubmit={enviar} className="chatbot-window__form">
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Pergunte ou peça uma recomendação..."
          maxLength={500}
          data-cy="chatbot-mensagem"
        />
        <button
          type="submit"
          disabled={enviando || texto.trim() === ""}
          data-cy="chatbot-enviar"
        >
          Enviar
        </button>
      </form>
    </div>
  );
}

export default Chatbot;
