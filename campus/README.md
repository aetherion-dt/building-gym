# 모의 조명 점검 · Lighting inspection · 照明点検

[3D 단지 관제](https://labs.atrn.ai/demo/building-gym/campus/fleet.html?lang=ko#estate) · [Explore in 3D](https://labs.atrn.ai/demo/building-gym/campus/fleet.html?lang=en#estate) · [3Dで点検](https://labs.atrn.ai/demo/building-gym/campus/fleet.html?lang=ja#estate)

![One floor with 18 colored zones and 200 individual fixtures](../docs/storey.png)

**단지 → 층 → 조명** · 건물을 누르거나 동·층을 고릅니다. 주황은 통신이 끊긴 조명, 보라는 재실 신호가 없는 구역입니다. B동 2층 9구역을 14시에 복구하면 현재 전력은 285.3 W에서 291.6 W로 늘고, 하루 전력량은 0.236 kWh 줄어듭니다. 배정과 복구는 새로 고칠 때까지 점검 목록에 반영됩니다.

**Campus → floor → fixture** · Pick a tower or use the selectors. Orange indicates an offline light and purple indicates missing occupancy. In the default 14:00 example, restoring B-02-09 raises the zone from 285.3 W to 291.6 W while reducing the full day by 0.236 kWh. A stuck fixture draws 60% of rated power until the repair. Open the details to follow the same assignment in the list. Reloading clears the session.

**全体 → フロア → 照明** · 建物を選び、各階の照明を確認できます。オレンジは通信断、紫は在室信号の欠測です。初期条件の14時にB棟2階の区画09を復旧すると、電力は285.3 Wから291.6 Wに増えますが、1日の電力量は0.236 kWh減ります。割当と復旧はページを再読み込みするまで点検一覧に反映されます。

[3개 동 조명 점검](fleet.html?lang=ko) · [English](fleet.html?lang=en) · [日本語](fleet.html?lang=ja)

가상 단지 100층, 1,800개 구역, 조명 20,000개를 대상으로 합니다. 실제 설비 제어나 점검 요청 전송은 없습니다.

1. 14시 맑음, 재실과 자연광 연동, 재실 신호 일부 누락 상태에서 구역 번호를 검색합니다.
2. 시설팀에 점검을 배정하고 모의 복구를 선택합니다. 구역 막대는 같은 시각과 정책의 복구 전후 전력(W)입니다. 느낌표는 통신이 끊긴 조명 번호입니다. 재실 신호 누락도 조명 통신 단절도 기기 고장의 증거는 아닙니다.
3. 점검 대상이 151곳에서 150곳으로 줄어드는지 확인합니다. 복구한 구역은 비교를 위해 잠시 고정됩니다. 배정·복구 내역에서 다시 선택해 복구를 되돌리고 배정을 취소할 수 있습니다. 확인 표시는 별개입니다.

| 구역 / Zone / 区画 | 복구 전 / Before / 復旧前 | 복구 후 / After / 復旧後 |
| --- | --- | --- |
| A-01-18 | 7번 조명 60% 고정 · 212.4 W | 재실 4명, 81% · 218.7 W |
| A-01-10 | 재실 미상, 100% · 360 W | 재실 6명, 자연광 56%p, 29% · 104.4 W |

조명당 30 W에 출력 비율을 곱합니다. 복구는 동일한 모의 입력에서 통신 또는 재실 신호를 정상화합니다. 예약 기준과 선택 정책 모두 24시간 내내 복구된 조건으로 다시 계산합니다. 하루 전력량(kWh)은 시간별 전력(kW)을 한 시간씩 합산한 값입니다. 배정과 복구는 새로고침하면 초기화됩니다.

**English** — Search either zone at 14:00 with the default settings. Assign to facilities, simulate restoration and compare watts. Light 7 reconnects in the first zone. Occupancy data returns in the second. Neither outage confirms hardware damage. Undo from the assigned or restored list. Both daily scenarios assume restoration for all 24 hours. Reload clears simulated jobs. No tickets or commands are sent.

**日本語** — 初期設定の14時に区画番号を検索し、設備班への割当、模擬復旧、電力比較の順に進みます。上段は7番の照明の通信、下段は在室信号が復旧します。いずれも機器故障とは断定できません。割当済み・復旧済みの一覧から取り消せます。両方式の日積算には終日復旧を適用します。再読み込みで作業履歴は消えます。実機の操作や依頼の送信はありません。

Run `node campus/fleet-test.js` from the project root to check both policies, day totals and undo.

## 24시간 비교 · Full-day comparison · 24時間の比較

A-01-18은 14시에 6.3 W 증가하지만, 동일한 하루를 복구 전후로 각각 계산하면 0.359 kWh 감소합니다. A-01-10은 7.373 kWh 감소합니다. 0선 위는 전력 증가, 아래는 감소입니다.

Each bar is the difference in watts at that hour. A full-day scenario sums 24 one-hour intervals with the same policy, weather and simulated occupancy. It assumes the restoration applies from midnight. The chart compares alternatives and does not measure a repair in progress.

A-01-18は14時に6.3 W増えますが、同じ一日を復旧前後で比較すると0.359 kWh減少します。A-01-10は7.373 kWh減少します。ゼロ線より上は増加、下は減少です。

![Restored signal and hourly changes](../docs/repair.png)
