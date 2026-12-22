import type { Draw } from "@/lib/types";
import { wheelAnalysis, type WheelPosition } from "@/lib/stats";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/** p-value cell, highlighted when it would pass a naive 0.05 test on its own. */
function PCell({ p }: { p: number }) {
  return (
    <TableCell
      className={`text-right tabular-nums ${
        p < 0.05 ? "font-semibold text-primary" : "text-muted-foreground"
      }`}
    >
      {p.toFixed(3)}
    </TableCell>
  );
}

function WheelTable({ title, wheels }: { title: string; wheels: WheelPosition[] }) {
  return (
    <div className="space-y-2">
      <div className="text-sm font-semibold">{title}</div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>หลัก</TableHead>
              <TableHead className="text-right">ออกบ่อยสุด</TableHead>
              <TableHead className="text-right">p (ความถี่)</TableHead>
              <TableHead className="text-right">รอบหมุนบ่อยสุด</TableHead>
              <TableHead className="text-right">p (รอบหมุน)</TableHead>
              <TableHead className="text-right">งวดหน้าเอียงไปเลข</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {wheels.map((w) => {
              const best = w.next.indexOf(Math.max(...w.next));
              const top = w.next[best];
              return (
                <TableRow key={w.label}>
                  <TableCell className="font-medium">{w.label}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    <b className="text-primary">{w.topDigit}</b>{" "}
                    <span className="text-muted-foreground">
                      ({w.counts[w.topDigit].toLocaleString()}/{w.observations.toLocaleString()})
                    </span>
                  </TableCell>
                  <PCell p={w.freqTest.pValue} />
                  <TableCell className="text-right tabular-nums">
                    +{w.topShift}{" "}
                    <span className="text-muted-foreground">
                      ({w.shiftCounts[w.topShift]} ครั้ง)
                    </span>
                  </TableCell>
                  <PCell p={w.shiftTest.pValue} />
                  <TableCell className="text-right tabular-nums">
                    {top > 0.1005 ? (
                      <>
                        <b className="text-primary">{best}</b>{" "}
                        <span className="text-muted-foreground">
                          {(100 * top).toFixed(1)}%
                        </span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">เท่ากัน 10%</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

/**
 * Per-wheel analysis: each digit position is drawn by its own wheel, so test each
 * wheel's digit frequency and its draw-to-draw rotation separately.
 */
export function WheelCard({ draws }: { draws: Draw[] }) {
  const first = wheelAnalysis(draws, "first");
  const last2 = wheelAnalysis(draws, "last2");
  const all = [...first, ...last2];
  const tests = all.length * 2;
  const flagged = all.reduce(
    (n, w) => n + (w.freqTest.pValue < 0.05 ? 1 : 0) + (w.shiftTest.pValue < 0.05 ? 1 : 0),
    0
  );
  const maxTilt = Math.max(...all.map((w) => Math.max(...w.next)));

  return (
    <Card className="border-primary/30">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          วิเคราะห์รายกงล้อ — ความถี่รายหลัก + รอบการหมุน
          <Badge variant={flagged > tests * 0.05 * 2 ? "destructive" : "secondary"}>
            {`${flagged}/${tests} การทดสอบ p < 0.05`}
          </Badge>
        </CardTitle>
        <CardDescription className="leading-relaxed">
          แต่ละหลักออกจากกงล้อของตัวเอง จึงวัดแยกทีละกงล้อ 2 แบบ: (1){" "}
          <b className="text-foreground">ความถี่รายหลัก</b> — รวมรางวัลที่ 1, 2, 3
          ที่ออกจากกงล้อชุดเดียวกัน (≈16 ตัวอย่างต่องวดต่อหลัก) และ (2){" "}
          <b className="text-foreground">รอบการหมุน</b> — กองสลากไม่เปิดเผยความเร็วกงล้อ
          แต่ถ้ากงล้อหมุนด้วยความเร็วคงที่ มันจะหยุดเลยจากตำแหน่งเดิมเป็นจำนวนช่องซ้ำ ๆ
          ระยะ (เลขงวดนี้ − เลขงวดก่อน) mod 10 จะออกไม่เท่ากัน นี่คือร่องรอยเดียวที่ความเร็วกงล้อทิ้งไว้ในผลรางวัล
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <WheelTable title="รางวัลที่ 1 (6 กงล้อ)" wheels={first} />
        <WheelTable title="เลขท้าย 2 ตัว (2 กงล้อ)" wheels={last2} />
        <p className="text-sm leading-relaxed text-muted-foreground">
          สูตรกงล้อเอาทั้งสองแบบมาคูณกันต่อหลัก ผ่านตัวประมาณแบบ Bayesian ที่ปรับตัวเอง:
          หลักที่ข้อมูลไม่ต่างจากการสุ่มจะได้น้ำหนักเท่ากันทุกเลขพอดี
          ตอนนี้กงล้อที่เอียงที่สุดให้น้ำหนักเลขเดียวสูงสุด{" "}
          <b className="text-foreground">{(100 * maxTilt).toFixed(1)}%</b> (เทียบ 10% ถ้าสุ่มล้วน)
          — เราทดสอบพร้อมกัน {tests} ครั้ง จึงคาดว่าจะเจอ p &lt; 0.05 โดยบังเอิญราว{" "}
          {(tests * 0.05).toFixed(1)}{" "}ครั้งอยู่แล้ว ผลทดสอบย้อนหลังของสูตรนี้อยู่ในตาราง &ldquo;สูตรไหนทำนายได้จริง?&rdquo;
        </p>
      </CardContent>
    </Card>
  );
}
