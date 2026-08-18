# @pachimanzi/p2p-sync

汎用 **WebRTC P2P 同期通信**。シグナリングだけサーバ、データはブラウザ同士。

マインスイーパー Live（観戦・スナップショット・チャット ACK・切断後再加入）で
回したノウハウを、ゲーム非依存のライブラリに切り出したものです。

リポジトリ: https://github.com/nono-l/p2p-sync

```bash
npm i github:nono-l/p2p-sync
```

## できること

| 層 | API | 用途 |
|----|-----|------|
| メッシュ | `P2PRoom` | 部屋キーでフルメッシュ。state / reliable の2チャネル |
| 同期プロトコル | `P2PSync` | スナップショット・request-snapshot・UUID イベント・ホスト ACK・rejoin |
| シグナリング | `createSignalingHandler` | GET poll + POST signal/leave（SQL 注入） |
| React（任意） | `useP2PRoom` | マウント寿命のバインディング + `rejoin()` |

## 設計上の前提

- **権威はクライアント**。順位・チート耐性が必要な対戦には使わない
- ICE で **相手の IP が見える**。知り合い同士の協力向け
- フルメッシュは O(N²)。部屋は **だいたい 8 人まで**
- 一部 NAT は繋がらない → `connectionState: "failed"` を UI に出す
- **`close()` は使い捨て**。切断後は **新しい `P2PRoom` を作って join**（`P2PSync.rejoin()`）

## 最小例

```ts
import { P2PRoom } from "@pachimanzi/p2p-sync";

const p2p = new P2PRoom({
  room: "doc-42",
  selfId: myId,
  name: "ani",
  signalingUrl: "/api/rtc", // default
  onConnected: () => console.log("名簿に載った"),
  onMessage: (from, data, channel) => {
    if (channel === "state") applySnapshot(data);
    else applyEvent(data);
  },
});
await p2p.join();
p2p.broadcast({ cursor }); // 捨ててよい連続状態
p2p.send({ chat: "hi" });  // 届いてほしいイベント
p2p.close();
```

### スナップショット + ACK

```ts
import { P2PSync } from "@pachimanzi/p2p-sync";

const sync = new P2PSync({
  room: "lv-xxxx",
  selfId,
  name,
  role: "host", // host は request-snapshot に答え、他人の event に ACK
  getSnapshot: () => board,
  onSnapshot: (state) => apply(state),
  onEvent: (payload, from, id) => addChat(payload),
  onAck: (id) => markGreen(id),
});
sync.start();
sync.publishSnapshot();
const id = sync.sendEvent({ body: "hello" });
// ホスト側で受信 → 自動 ack(id)
// 送り主 onAck → 緑
```

## シグナリングのマウント

```ts
import { createSignalingHandler } from "@pachimanzi/p2p-sync/signaling";

const handle = createSignalingHandler({
  query: (text, params) => sql.query(text, params),
});
// GET/POST /api/rtc → handle(request)
```

GET `?room&peer&name&since` が join + 心拍 + inbox。  
POST `{ op: "signal" | "leave", ... }`。

名簿 TTL 既定 **30秒**。タブが止まると消えるので、復帰時は `rejoin()`。

## チャネル使い分け

1. `broadcast()` = 不可靠。位置・盤面・カーソル（20–30Hz まで）
2. `send()` = 可靠。チャット、開始、ACK
3. 後から入った人は何も知らない → `request-snapshot` を送り、既存ピアの1人が答える
4. ピアが名簿から消えたらローカル実体を捨てる

## License

MIT
