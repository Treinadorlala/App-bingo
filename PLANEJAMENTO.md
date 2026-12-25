# Bingo (nome provisório) — Planta do projeto

## Estado atual
Na festa, iPhones conectavam e Android não. Publicado caminho reserva: se a ligação direta não abrir em 6 s, o jogador conecta pelo servidor MQTT público broker.emqx.io (js/ponte.js; mqtt 5.3.5, licença MIT). Passam por ele apelido, código da cartela, pedras e batidas; nada é guardado pelo app. Causa provável, não confirmada. Testado só com servidor local; aguardando teste nos celulares.

Repositório: github.com/Treinadorlala/App-bingo (público). Publicação: GitHub Pages, branch main, raiz; endereço esperado https://treinadorlala.github.io/App-bingo/ (ativado).

## Pedido inicial do dono (palavras dele)
App web para bingo, com animação de roleta, cartelas compartilhadas por QR code, seletor de cartela batida na horizontal, vertical ou cheia, conferência rápida "e mais".

## Funções pedidas (entram na primeira versão, detalhes a definir)
1. Sorteio com globo de bingo animado: gira rápido e solta a pedra (troca: era roleta).
2. Cartela enviada ao jogador por QR code.
3. Escolha da forma de vitória: linha ou coluna (vale qualquer uma, padrão), só linha, só coluna ou cartela cheia.
4. Conferência rápida da cartela batida.

## Cenário principal (aprovado)
Festa entre amigos ou família: simples, sem controle de venda de cartelas.

## Ideias aprovadas
1. Jogador sem cadastro e sem instalar nada: lê o QR e a cartela abre no navegador.
2. Aviso de "falta 1 número".
3. Desfazer último número sorteado, com confirmação.
4. Cartela para imprimir, com QR de conferência.
5. Várias rodadas, cada uma com prêmio e forma de vitória.
6. Uso de cartela física comprada em loja de variedades (pedido do dono).

Descartadas pelo dono: telão e voz (não precisa).
Globo: aro dourado, base de madeira, som de globo rolando (aprovado). Pedra sorteada abaixo da base, sem cobrir (aprovado).

Cartela (aprovado): padrão 75 pedras, grade 5x5 B-I-N-G-O. Cartela física é cadastrada por foto e conferida pelo app. Aviso de "falta 1" só vale para cartela cadastrada.

## Visão (aprovada com os ajustes: globo, sem telão, sem voz)
Primeira versão: sorteio com globo animado, desfazer; cartelas por QR code; cartela para imprimir com QR; cartela física por foto, com correção dos números na tela antes de salvar; formas de vitória horizontal, vertical e cheia; conferência rápida; aviso de falta 1; várias rodadas.
Fica para depois: diagonal e quatro cantos, login, pagamento ou venda de cartelas, jogo à distância, histórico de festas.
Sucesso: uma festa inteira sem conferir número na mão e sem discussão sobre quem bateu; cartela física cadastrada em menos de 1 minuto.
Espaço central da cartela: livre (a confirmar na foto da cartela real).

## Quem usa (aprovado)
Organizador: pelo celular, no meio da festa. Cria a rodada, escolhe a forma de vitória, gira o globo, desfaz, mostra o QR e confere batida. Não altera números da cartela de um jogador.
Jogador: no celular, sem cadastro, possivelmente com pouca familiaridade. Entra por QR, vê a própria cartela, cadastra cartela física por foto e avisa que bateu. Não gira o globo, não desfaz, não muda a forma de vitória nem vê cartelas dos outros.
Organizador jogar: escolhido a cada festa.

## Telas (aprovado)
1. Início: criar festa ou entrar (público).
2. Preparar rodada: prêmio, forma de vitória, se o organizador joga (organizador).
3. Convite: QR code (organizador).
4. Globo: girar, desfazer, números sorteados, alerta de falta 1 (organizador).
5. Minha cartela (jogador).
6. Cadastrar cartela física: foto e correção (jogador e organizador).
7. Conferência da batida (todos veem o resultado da própria; organizador confirma).
8. Cartelas para imprimir (organizador).
QR: um por festa; o app entrega uma cartela diferente para cada pessoa, ou a pessoa fotografa a cartela física.

## Fluxos (aprovado)
Entrar: ler o QR, digitar o nome, escolher cartela do app ou foto da física, cair em Minha cartela. Erro: QR não abre, digitar o código da festa; foto ilegível, refazer ou digitar os números. Voltar: ler o QR de novo devolve a mesma cartela no mesmo celular.
Sorteio: girar, pedra sai, cartelas atualizam. Erro: sem internet, avisa e não sorteia até voltar; número errado, desfazer com confirmação.
Batida: o jogador toca em "Bati!", o sorteio pausa e o celular do organizador confere. Certa: mostra o vencedor. Errada: mostra o que falta e o sorteio continua.
Empate (aprovado): o app sugere desempate pela pedra maior, mas o organizador pode resolver de forma livre (ex.: dividir o prêmio ou outra brincadeira) e marcar o vencedor.

## O que não pode dar errado (rascunho, testes a definir)
1. Número nunca é sorteado duas vezes na mesma rodada.
2. O sorteio e a conferência são feitos pelo celular do organizador, nunca pela tela do jogador.
3. Nenhuma cartela repetida no mesmo evento.
4. Recarregar ou perder a internet não apaga a rodada.
5. Cartela lida por foto só vale depois que a pessoa confere os números na tela.
6. Batida só é aceita com números já sorteados na rodada, conferidos pelo celular do organizador.

## Decisão do dono
Sem Supabase e sem nada salvo: festas momentâneas, como fim de ano. (Substitui a proposta com banco de dados.)

## Arquitetura (aprovada: dois modos)
App web estático e gratuito (PWA). O celular do organizador sorteia, confere e guarda a festa; os jogadores se conectam direto a ele (WebRTC com PeerJS, serviço público só para apresentar os aparelhos). Sem banco de dados e sem contas.
Cópia temporária no celular do organizador apenas para sobreviver a recarregamento; apagada ao encerrar a festa.
Foto da cartela lida no próprio celular, sem guardar.
Modo conectado (preferido, mesmo Wi-Fi): marcação automática, "Bati!" e aviso de falta 1.
Modo sem conexão (se a conexão falhar): jogador marca na mão, sem aviso de falta 1 e sem "Bati!"; organizador confere lendo o QR da cartela ou fotografando a física. Uma cartela já aberta continua no celular do jogador.
Limites: a tela do organizador precisa ficar aberta; redes diferentes podem falhar (mesmo Wi-Fi é o indicado); precisa de internet. Ainda não testado.

## Plano de ondas (aprovado)
Cada onda só começa após o teste da pessoa na anterior.

1. Sorteio no celular do organizador: preparar rodada, globo, som, histórico, desfazer, várias rodadas. Teste: girar 10 vezes sem repetir; recarregar e nada some.
2. Cartelas e modo sem conexão: QR da festa, cartela única, marcar na mão, conferir por QR, linha, coluna e cheia. Teste: dois celulares com cartelas diferentes; conferência certa e errada.
3. Modo conectado: marcação automática, "Bati!", pausa, falta 1, empate. Teste: dois celulares no mesmo Wi-Fi; batida falsa é recusada.
4. Cartela física por foto, com correção. Teste: fotografar uma cartela de loja em menos de 1 minuto.
5. Imprimir cartelas, instalar no celular, confete e publicação. Teste: ensaio de uma rodada completa.

Cobertura: regra 1 (ondas 1 e 3), regra 2 (2 e 3), regra 3 (2), regra 4 (1 e 3), regra 5 (4), regra 6 (3).

## Código (onda 1)
HTML, CSS e JavaScript puros, sem instalação. index.html (telas), css/app.css, js/jogo.js (regras), js/globo.js (animação e som), js/app.js (telas), testes/jogo.test.js, montar.js (gera bingo.html). A opção "organizador joga" entra na onda 2.

## Código (onda 2)
js/cartela.js (cartela gerada de um código de 6 caracteres, conferência), js/cartelas-tela.js (convite, cartela, conferência), js/vendor (qrcode-generator 1.4.4, licença MIT; jsQR 1.4.0, licença Apache 2.0). A cartela é sorteada no celular do jogador; repetição é improvável, não impossível. Sem service worker ainda: recarregar sem internet não abre.

## Código (onda 3)
js/conexao.js (modo conectado, PeerJS 1.5.5 em js/vendor, licença MIT). O organizador confere as batidas e envia o estado; jogadores e organizador trocam um sinal a cada 3 s e desistem de quem fica mudo. Sem conexão, a cartela volta a ser marcada na mão.

## Código (onda 4)
js/foto.js (foto, leitura com Tesseract.js 5.1.1 guardado em js/vendor/ocr, licença Apache 2.0; a foto não sai do celular). A cartela de papel vira o código "F" + 48 dígitos, que usa a mesma conferência das outras.

## Código (onda 5)
js/extras.js (confete, impressão, instalação), sw.js (rede primeiro, cópia sem internet), manifest.webmanifest, icones/. O leitor de foto fica guardado depois do primeiro uso.

## Terreno pesquisado
Jogo de azar com exploração comercial é proibido no Brasil. O PL 2.234/2022, que libera bingos, não tem aprovação final confirmada (conferir no Senado). Bingo beneficente pode exigir autorização. Confirmar antes de vender o app para eventos com cartela paga.
