from flask import Blueprint, render_template, request, jsonify
from app import db
from app.models import Node, Connection
from datetime import datetime

main = Blueprint('main', __name__)

# ─── Pages ────────────────────────────────────────────────────────────────────

@main.route('/')
def landing():
    return render_template('landing.html')

@main.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@main.route('/history')
def history():
    nodes = Node.query.order_by(Node.date.desc()).all()
    return render_template('history.html', nodes=nodes)

@main.route('/node/<int:node_id>')
def node_detail(node_id):
    node = Node.query.get_or_404(node_id)
    effects = [c.target for c in node.effects.all()]
    causes  = [c.source for c in node.causes.all()]
    return render_template('node_detail.html', node=node, effects=effects, causes=causes)

# ─── API: Nodes ───────────────────────────────────────────────────────────────

@main.route('/api/nodes', methods=['GET'])
def get_nodes():
    node_type = request.args.get('type')
    if node_type:
        nodes = Node.query.filter_by(node_type=node_type).order_by(Node.date).all()
    else:
        nodes = Node.query.order_by(Node.date).all()
    return jsonify([n.to_dict() for n in nodes])


@main.route('/api/nodes', methods=['POST'])
def create_node():
    data = request.get_json()
    if not data or not data.get('title'):
        return jsonify({'error': 'Title is required'}), 400

    node = Node(
        title       = data['title'],
        description = data.get('description', ''),
        date        = datetime.strptime(data['date'], '%Y-%m-%d').date() if data.get('date') else datetime.utcnow().date(),
        node_type   = data.get('node_type', 'neutral'),
        pos_x       = data.get('pos_x', 300.0),
        pos_y       = data.get('pos_y', 200.0),
    )
    db.session.add(node)

    # Auto-connect to parent if provided
    if data.get('parent_id'):
        parent = Node.query.get(data['parent_id'])
        if parent:
            conn = Connection(source_id=parent.id, target_id=node.id)
            db.session.add(conn)

    db.session.commit()
    return jsonify(node.to_dict()), 201


@main.route('/api/nodes/<int:node_id>', methods=['GET'])
def get_node(node_id):
    node = Node.query.get_or_404(node_id)
    data = node.to_dict()
    data['effects'] = [c.target.to_dict() for c in node.effects.all()]
    data['causes']  = [c.source.to_dict() for c in node.causes.all()]
    return jsonify(data)


@main.route('/api/nodes/<int:node_id>', methods=['PUT'])
def update_node(node_id):
    node = Node.query.get_or_404(node_id)
    data = request.get_json()

    if 'title'       in data: node.title       = data['title']
    if 'description' in data: node.description = data['description']
    if 'node_type'   in data: node.node_type   = data['node_type']
    if 'pos_x'       in data: node.pos_x       = data['pos_x']
    if 'pos_y'       in data: node.pos_y       = data['pos_y']
    if 'date'        in data:
        node.date = datetime.strptime(data['date'], '%Y-%m-%d').date()

    db.session.commit()
    return jsonify(node.to_dict())


@main.route('/api/nodes/<int:node_id>', methods=['DELETE'])
def delete_node(node_id):
    node = Node.query.get_or_404(node_id)
    db.session.delete(node)
    db.session.commit()
    return jsonify({'message': 'Node deleted'})


# ─── API: Connections ─────────────────────────────────────────────────────────

@main.route('/api/connections', methods=['GET'])
def get_connections():
    conns = Connection.query.all()
    return jsonify([c.to_dict() for c in conns])


@main.route('/api/connections', methods=['POST'])
def create_connection():
    data = request.get_json()
    if not data.get('source_id') or not data.get('target_id'):
        return jsonify({'error': 'source_id and target_id required'}), 400

    # Prevent duplicate connections
    existing = Connection.query.filter_by(
        source_id=data['source_id'],
        target_id=data['target_id']
    ).first()
    if existing:
        return jsonify({'error': 'Connection already exists'}), 409

    conn = Connection(
        source_id = data['source_id'],
        target_id = data['target_id'],
        label     = data.get('label', ''),
    )
    db.session.add(conn)
    db.session.commit()
    return jsonify(conn.to_dict()), 201


@main.route('/api/connections/<int:conn_id>', methods=['DELETE'])
def delete_connection(conn_id):
    conn = Connection.query.get_or_404(conn_id)
    db.session.delete(conn)
    db.session.commit()
    return jsonify({'message': 'Connection deleted'})


# ─── API: Stats ───────────────────────────────────────────────────────────────

@main.route('/api/stats', methods=['GET'])
def get_stats():
    return jsonify({
        'total':    Node.query.count(),
        'positive': Node.query.filter_by(node_type='positive').count(),
        'negative': Node.query.filter_by(node_type='negative').count(),
        'neutral':  Node.query.filter_by(node_type='neutral').count(),
        'connections': Connection.query.count(),
    })
