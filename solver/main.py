from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from sympy import sympify, latex, simplify, integrate, diff
from sympy.parsing.sympy_parser import parse_expr
from typing import Optional
import asyncio

app = FastAPI()


class SolveRequest(BaseModel):
    expression: str
    mode: str


class SolveResponse(BaseModel):
    result: Optional[str]
    latex: Optional[str]
    error: Optional[str]


async def run_with_timeout(func, *args, timeout=10):
    try:
        return await asyncio.wait_for(func(*args), timeout=timeout)
    except asyncio.TimeoutError:
        raise HTTPException(status_code=504, detail="Solver timed out")


@app.post("/solve", response_model=SolveResponse)
async def solve(req: SolveRequest):
    expr = req.expression
    mode = req.mode

    def compute():
        try:
            e = parse_expr(expr, evaluate=True)
            if mode == "simplify":
                r = simplify(e)
            elif mode == "integrate":
                r = integrate(e)
            elif mode == "differentiate":
                r = diff(e)
            elif mode == "verify":
                r = simplify(e)
            else:
                r = simplify(e)
            return str(r), latex(r)
        except Exception as ex:
            raise ex

    try:
        result_str, result_latex = await asyncio.get_event_loop().run_in_executor(None, compute)
        return {"result": result_str, "latex": result_latex, "error": None}
    except Exception as e:
        return {"result": None, "latex": None, "error": str(e)}
